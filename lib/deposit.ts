import { allocate } from "./allocate";
import { q, tx } from "./db";
import { stkQuery } from "./mpesa";

/**
 * Check a pending STK push with Safaricom and, on success, credit it (split across cards if a rule has that account name).
 * The only way money enters the app, so nothing a caller sends is trusted beyond the request id.
 */
export async function settle(checkoutId: string) {
  const [row] = await q<{ status: string; message: string | null }>("SELECT status, message FROM mpesa_requests WHERE checkout_id = $1", [checkoutId]);
  if (!row || row.status !== "pending") return row ?? null;
  const result = await stkQuery(checkoutId);
  if (result.status === "pending") return result;

  await tx(async (c) => {
    // Claiming the row first means a poll and a callback can't both credit it.
    const [req] = (
      await c.query("UPDATE mpesa_requests SET status = $2, message = $3 WHERE checkout_id = $1 AND status = 'pending' RETURNING user_id AS uid, amount, account", [checkoutId, result.status, result.message])
    ).rows;
    if (!req || result.status !== "completed") return;
    const { uid, amount, account } = req;
    await c.query("SELECT 1 FROM users WHERE id = $1 FOR UPDATE", [uid]);
    const cards = (await c.query("SELECT id FROM cards WHERE user_id = $1 AND status = 'active' ORDER BY seq FOR UPDATE", [uid])).rows;
    const rules = (await c.query("SELECT name, shares, paused FROM split_rules WHERE user_id = $1", [uid])).rows;
    const r = allocate(amount, account, rules, cards.map((card) => card.id));
    for (const p of r.parts) await c.query("UPDATE cards SET balance = balance + $3 WHERE user_id = $1 AND id = $2", [uid, p.id, p.amount]);
    await c.query("UPDATE users SET unallocated = unallocated + $2 WHERE id = $1", [uid, r.unallocated]);
    const log = "INSERT INTO transactions (user_id, title, kind, method, category, amount) VALUES ($1, $2, $3, $4, $5, $6)";
    await c.query(log, [uid, account, "in", "M-Pesa", "Income", amount]);
    if (r.parts.length)
      await c.query("INSERT INTO transactions (user_id, title, kind, method, category, amount, card_moves) VALUES ($1, $2, 'split', $3, 'Transfer', $4, $5)", [
        uid,
        `${account} split`,
        `${r.parts.length} cards · Auto`,
        amount - r.unallocated,
        Object.fromEntries(r.parts.map((p) => [p.id, p.amount])),
      ]);
  });
  return result;
}
