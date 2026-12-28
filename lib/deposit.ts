import { allocate, type Rule } from "./allocate";
import { q, tx } from "./db";
import type { PoolClient } from "pg";
import { pullTransactions, stkQuery } from "./mpesa";
import { ourDeposits, pullHours, wanyusName } from "./paybill";

/** Add a deposit to the user's money, split across cards if a rule has that account name (with or without "Wanyus"). */
async function credit(c: PoolClient, uid: string, amount: number, account: string, receipt: string | null = null) {
  const bare = (name: string) => wanyusName(name) ?? name;
  await c.query("SELECT 1 FROM users WHERE id = $1 FOR UPDATE", [uid]);
  const cards = (await c.query("SELECT id FROM cards WHERE user_id = $1 AND status = 'active' ORDER BY seq FOR UPDATE", [uid])).rows;
  const rules = (await c.query<Rule>("SELECT name, shares, paused FROM split_rules WHERE user_id = $1", [uid])).rows.map((r) => ({ ...r, name: bare(r.name) }));
  const r = allocate(amount, bare(account), rules, cards.map((card) => card.id));
  for (const p of r.parts) await c.query("UPDATE cards SET balance = balance + $3 WHERE user_id = $1 AND id = $2", [uid, p.id, p.amount]);
  await c.query("UPDATE users SET unallocated = unallocated + $2 WHERE id = $1", [uid, r.unallocated]);
  await c.query("INSERT INTO transactions (user_id, title, kind, method, category, amount, reference) VALUES ($1, $2, 'in', 'M-Pesa', 'Income', $3, $4)", [uid, account, amount, receipt]);
  if (r.parts.length)
    await c.query("INSERT INTO transactions (user_id, title, kind, method, category, amount, card_moves) VALUES ($1, $2, 'split', $3, 'Transfer', $4, $5)", [
      uid,
      `${account} split`,
      `${r.parts.length} cards · Auto`,
      amount - r.unallocated,
      Object.fromEntries(r.parts.map((p) => [p.id, p.amount])),
    ]);
}

/**
 * Check a pending STK push with Safaricom and, on success, credit it (split across cards if a rule has that account name).
 * Nothing a caller sends is trusted beyond the request id.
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
    await credit(c, req.uid, req.amount, req.account);
  });
  return result;
}

/**
 * Credit payments people made straight to the paybill as "Wanyus…". The paybill is shared, so other account names are ignored.
 * Payments from before the first poll are skipped: see db/migrations/0023_paybill_polling.sql.
 * Safe to run at any time, twice at once included. Returns how many were credited.
 */
export async function pullDeposits() {
  // shortcut: the account name does not say whose money it is, so it is only credited while there is a single user.
  const users = await q<{ id: string }>("SELECT id FROM users LIMIT 2");
  const uid = users.length === 1 ? users[0].id : null;
  // The no-op update makes RETURNING answer with the saved row too.
  const [{ since }] = await q<{ since: Date }>("INSERT INTO paybill_polling DEFAULT VALUES ON CONFLICT (id) DO UPDATE SET id = true RETURNING since");
  const hours = pullHours(since);
  for (const d of hours > 0 ? ourDeposits(await pullTransactions(hours)) : [])
    await q("INSERT INTO paybill_deposits (receipt, user_id, amount, account) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING", [d.receipt, uid, d.amount, d.account]);

  let credited = 0;
  for (const { receipt } of await q<{ receipt: string }>("SELECT receipt FROM paybill_deposits WHERE credited_at IS NULL AND user_id IS NOT NULL"))
    await tx(async (c) => {
      // Claiming the row first means two polls can't both credit it.
      const [d] = (await c.query("UPDATE paybill_deposits SET credited_at = now() WHERE receipt = $1 AND credited_at IS NULL AND user_id IS NOT NULL RETURNING user_id AS uid, amount, account", [receipt])).rows;
      if (!d) return;
      await credit(c, d.uid, d.amount, d.account, receipt);
      credited++;
    });
  const [{ held }] = await q<{ held: number }>("SELECT count(*) AS held FROM paybill_deposits WHERE user_id IS NULL AND credited_at IS NULL");
  if (held) console.error(`${held} paybill deposits have no user. Set paybill_deposits.user_id to credit them.`);
  return credited;
}

let lastPull = 0;
/** For page loads: poll now unless this server did in the last 30 seconds. Never throws. */
export async function pullSoon() {
  if (Date.now() - lastPull < 30_000) return;
  lastPull = Date.now();
  await pullDeposits().catch((e) => console.error("Paybill poll failed:", e));
}
