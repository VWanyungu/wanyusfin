import { createCard, currentUid, listCards, parseCard } from "@/lib/cards";

const err = (error: string, status: number) => Response.json({ error }, { status });

export async function GET() {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);
  return Response.json((await listCards(uid)).filter((c) => c.status === "active"));
}

export async function POST(req: Request) {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);
  const input = parseCard(await req.json().catch(() => null));
  if (typeof input === "string") return err(input, 400);
  const card = await createCard(uid, input);
  return typeof card === "string" ? err(card, 409) : Response.json(card, { status: 201 });
}
