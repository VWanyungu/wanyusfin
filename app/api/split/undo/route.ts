import { canUndo } from "@/lib/allocate";
import { currentUid } from "@/lib/cards";
import { tx } from "@/lib/db";

const err = (error: string, status: number) => Response.json({ error }, { status });

/** Body: { id }. Takes a split less than 24 hours old back off the cards and into Unallocated. */
export async function POST(req: Request) {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);
  const id = (await req.json().catch(() => null))?.id;
  if (!Number.isSafeInteger(id)) return err("Invalid split", 400);

  // Nothing is written until the checks pass, so returning early inside the transaction is safe.
  const refused = await tx(async (c) => {
    // Same lock order as lib/deposit.ts: the user, then the cards. The user lock also stops a double undo.
    await c.query("SELECT 1 FROM users WHERE id = $1 FOR UPDATE", [uid]);
    const [split] = (
      await c.query(
        "SELECT title, amount, card_moves AS moves FROM transactions WHERE user_id = $1 AND id = $2 AND kind = 'split' AND card_moves IS NOT NULL AND undone_at IS NULL AND created_at > now() - interval '24 hours'",
        [uid, id],
      )
    ).rows;
    if (!split) return "This split can no longer be undone";
    const cards = (await c.query("SELECT id, balance FROM cards WHERE user_id = $1 AND status = 'active' FOR UPDATE", [uid])).rows;
    const moves: Record<string, number> = split.moves;
    if (!canUndo(moves, Object.fromEntries(cards.map((card) => [card.id, card.balance])))) return "Some of this money has already left its card";

    for (const [card, amount] of Object.entries(moves)) await c.query("UPDATE cards SET balance = balance - $3 WHERE user_id = $1 AND id = $2", [uid, card, amount]);
    await c.query("UPDATE users SET unallocated = unallocated + $2 WHERE id = $1", [uid, split.amount]);
    await c.query("UPDATE transactions SET undone_at = now() WHERE id = $1", [id]);
    // A reversing row, so each card's history and statements still add up to its balance.
    await c.query("INSERT INTO transactions (user_id, title, kind, method, category, amount, card_moves) VALUES ($1, $2, 'between', 'Undo split', 'Transfer', $3, $4)", [
      uid,
      `${split.title} undone`,
      split.amount,
      Object.fromEntries(Object.entries(moves).map(([card, amount]) => [card, -amount])),
    ]);
    return null;
  });
  return refused ? err(refused, 409) : Response.json({ ok: true });
}
