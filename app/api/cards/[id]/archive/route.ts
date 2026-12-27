import { archiveCard, currentUid } from "@/lib/cards";

const err = (error: string, status: number) => Response.json({ error }, { status });

/** Body: { to: "<card id>" | "unallocated" }. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);
  const b = await req.json().catch(() => null);
  if (typeof b?.to !== "string") return err("Pick where the money should go", 400);
  const card = await archiveCard(uid, (await params).id, b.to);
  if (!card) return err("Card not found", 404);
  return typeof card === "string" ? err(card, 400) : Response.json({ ok: true });
}
