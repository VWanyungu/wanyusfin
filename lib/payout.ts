import { timingSafeEqual } from "node:crypto";
import { q, tx } from "./db";
import { payout, payoutStatus } from "./mpesa";
import { byPhone, type Payee } from "./phone";
import { sign } from "./session";

const sig = (id: number) => sign(`payout:${id}`);

/** The URL Daraja reports to. The signature stops anyone else marking a payment paid or refunded. */
export function resultUrl(id: number, timeout?: boolean) {
  const base = process.env.MPESA_PAYOUT_CALLBACK_URL;
  if (!base) throw new Error("MPESA_PAYOUT_CALLBACK_URL is not set");
  return `${base}?id=${id}&sig=${sig(id)}${timeout ? "&timeout=1" : ""}`;
}

export function signedByUs(id: number, got: string) {
  const want = Buffer.from(sig(id));
  return want.length === got.length && timingSafeEqual(want, Buffer.from(got));
}

/** Save why a payment is still pending, to show on it. */
export const noteProblem = (id: number, problem: string) => q("UPDATE transactions SET problem = $2 WHERE id = $1 AND status = 'pending'", [id, problem]);

/** Close a pending payment, once. A failed one is refunded to its card, or to Unallocated if that card is gone. */
export async function settlePayout(id: number, ok: boolean, receipt: string | null, problem: string | null) {
  await tx(async (c) => {
    const [row] = (
      await c.query(
        `UPDATE transactions SET status = $2, reference = $3, problem = $4, balance_after = CASE WHEN $2 = 'failed' THEN NULL ELSE balance_after END
         WHERE id = $1 AND status = 'pending' AND kind = 'out' RETURNING user_id AS uid, -amount AS amount, card_id`,
        [id, ok ? "completed" : "failed", receipt, problem],
      )
    ).rows;
    if (!row || ok) return;
    await c.query("SELECT 1 FROM users WHERE id = $1 FOR UPDATE", [row.uid]); // same lock order as a payment
    const card = row.card_id && (await c.query("UPDATE cards SET balance = balance + $3 WHERE user_id = $1 AND id = $2 AND status = 'active'", [row.uid, row.card_id, row.amount])).rowCount;
    if (!card) await c.query("UPDATE users SET unallocated = unallocated + $2 WHERE id = $1", [row.uid, row.amount]);
  });
}

/** Hand an already debited payment to Daraja. Returns null, or why it was rejected (the money has then been returned). */
export async function dispatch(id: number, payee: Payee, amount: number, ourId: string) {
  // Send and Pochi carry our own id, saved first so the payment can be queried even if Daraja never answers.
  const remember = (mpesaId: string) => q("UPDATE transactions SET mpesa_id = $2 WHERE id = $1", [id, mpesaId]);
  if (byPhone(payee.mode)) await remember(ourId);
  const result = await payout(payee, amount, ourId, (timeout) => resultUrl(id, timeout));
  if (result.originatorId) await remember(result.originatorId);
  if (result.state === "unknown") await noteProblem(id, result.error);
  if (result.state !== "rejected") return null;
  await settlePayout(id, false, null, result.error);
  return result.error;
}

/**
 * Ask Daraja about payments still pending after 2 minutes, each at most every 5. Pass an id to check just that one.
 * A B2B payment whose request timed out has no Daraja id, so it cannot be asked about and stays pending.
 */
export async function checkPending(id: number | null = null) {
  const rows = await q<{ id: string; mpesa_id: string }>(
    `UPDATE transactions SET checked_at = now() WHERE id IN (
       SELECT id FROM transactions WHERE status = 'pending' AND mpesa_id IS NOT NULL AND ($1::bigint IS NULL OR id = $1)
         AND created_at < now() - interval '2 minutes' AND (checked_at IS NULL OR checked_at < now() - interval '5 minutes')
       ORDER BY checked_at NULLS FIRST LIMIT 20 FOR UPDATE SKIP LOCKED
     ) RETURNING id, mpesa_id`,
    [id],
  );
  for (const r of rows) {
    const asked = await payoutStatus(r.mpesa_id, (timeout) => `${resultUrl(Number(r.id), timeout)}${timeout ? "" : "&query=1"}`);
    if (asked.state !== "accepted") await noteProblem(Number(r.id), `Could not ask M-Pesa how this payment went. ${asked.error}`);
  }
  return rows.length;
}
