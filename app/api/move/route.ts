import { currentUid, moveMoney } from "@/lib/cards";

const err = (error: string, status: number) => Response.json({ error }, { status });

/** Body: { from, to: "<card id>" | "unallocated", amount }. */
export async function POST(req: Request) {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);
  const b = await req.json().catch(() => null);
  if (typeof b?.from !== "string" || typeof b?.to !== "string") return err("Pick where the money should go", 400);
  const refused = await moveMoney(uid, b.from, b.to, b.amount);
  return refused ? err(refused, 400) : Response.json({ ok: true });
}
