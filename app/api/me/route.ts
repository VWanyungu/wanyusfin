import { currentUid } from "@/lib/cards";
import { q } from "@/lib/db";

const signedOut = () => Response.json({ error: "Not signed in" }, { status: 401 });

/** The signed-in user, or 401 (also 401 while the account has no PIN yet). */
export async function GET() {
  const uid = await currentUid();
  const [user] = uid ? await q<{ id: string; phone: string; name: string | null }>("SELECT id, phone, name FROM users WHERE id = $1", [uid]) : [];
  return user ? Response.json(user) : signedOut();
}

/** { defaultCard: "<card id>" | null } */
export async function PATCH(req: Request) {
  const uid = await currentUid();
  if (!uid) return signedOut();
  const card = (await req.json().catch(() => null))?.defaultCard;
  if (card !== null && typeof card !== "string") return Response.json({ error: "Invalid setting" }, { status: 400 });
  const set = await q(
    "UPDATE users SET default_card = $2 WHERE id = $1 AND ($2::text IS NULL OR EXISTS (SELECT 1 FROM cards WHERE user_id = $1 AND id = $2 AND status = 'active')) RETURNING id",
    [uid, card],
  );
  return set.length ? Response.json({ ok: true }) : Response.json({ error: "Card not found" }, { status: 400 });
}
