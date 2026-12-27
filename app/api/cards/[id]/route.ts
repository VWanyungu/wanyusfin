import { currentUid, getCard, parseCard, updateCard } from "@/lib/cards";
import { q } from "@/lib/db";
import { loosensLock } from "@/lib/phone";
import { checkPin, type PinUser } from "@/lib/pin";

const err = (error: string, status: number) => Response.json({ error }, { status });

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);
  const b = await req.json().catch(() => null);
  const { id } = await params;
  const was = await getCard(uid, id);
  const input = parseCard(b, was?.payees);
  if (typeof input === "string") return err(input, 400);
  if (was && loosensLock(was, input)) {
    const [user] = await q<PinUser>("SELECT id, pin_hash, locked_until FROM users WHERE id = $1", [uid]);
    const wrong = await checkPin(user, String(b.pin), "Incorrect PIN");
    // 403, not 401: a mistyped PIN must not read as "signed out".
    if (wrong) return err(wrong.error, wrong.status === 401 ? 403 : wrong.status);
  }
  const card = await updateCard(uid, id, input);
  if (!card) return err("Card not found", 404);
  return typeof card === "string" ? err(card, 409) : Response.json(card);
}
