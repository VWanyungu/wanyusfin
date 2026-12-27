import { currentUid } from "@/lib/cards";
import { isDuplicate, q } from "@/lib/db";

const err = (error: string, status: number) => Response.json({ error }, { status });

/** Create a rule, or replace rule `id`: { id?, name, shares: { cardId: percent } }. */
export async function POST(req: Request) {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);

  const b = await req.json().catch(() => null);
  const name = typeof b?.name === "string" ? b.name.trim() : "";
  const id = b?.id;
  const shares = b?.shares;
  if (!name || name.length > 12) return err("Account name must be 1–12 characters", 400);
  if (id !== undefined && !Number.isSafeInteger(id)) return err("Invalid rule", 400);
  if (!shares || typeof shares !== "object" || Array.isArray(shares)) return err("Invalid split", 400);
  const values = Object.values(shares) as number[];
  if (values.some((v) => !Number.isInteger(v) || v < 0 || v > 100)) return err("Each share must be a whole percent from 0 to 100", 400);
  if (values.reduce((a, b) => a + b, 0) > 100) return err("Shares add up to more than 100%", 400);

  try {
    const rows =
      id === undefined
        ? await q("INSERT INTO split_rules (user_id, name, shares) VALUES ($1, $2, $3) RETURNING id", [uid, name, JSON.stringify(shares)])
        : await q("UPDATE split_rules SET name = $3, shares = $4 WHERE user_id = $1 AND id = $2 RETURNING id", [uid, id, name, JSON.stringify(shares)]);
    return rows.length ? Response.json({ ok: true }) : err("Rule not found", 404);
  } catch (e) {
    if (isDuplicate(e)) return err("You already have a rule for that account name", 409);
    throw e;
  }
}
