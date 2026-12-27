import { randomBytes } from "node:crypto";
import { currentUid } from "@/lib/cards";
import { q } from "@/lib/db";
import { checkPin, type PinUser } from "@/lib/pin";

const TTL_MS = 2 * 60_000;
const err = (error: string, status: number) => Response.json({ error }, { status });

/**
 * A single-use challenge. With { pin } (signed in) it authorizes turning biometrics on: a borrowed, unlocked phone
 * must not be able to enrol a new finger. With no body it is for signing in.
 */
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  let user: (PinUser & { phone: string; name: string | null }) | undefined;
  if (b?.pin !== undefined) {
    const uid = await currentUid();
    if (!uid) return err("Not signed in", 401);
    [user] = await q<NonNullable<typeof user>>("SELECT id, phone, name, pin_hash, locked_until FROM users WHERE id = $1", [uid]);
    const wrong = await checkPin(user, String(b.pin), "Incorrect PIN");
    // 403, not 401: a mistyped PIN must not read as "signed out".
    if (wrong) return err(wrong.error, wrong.status === 401 ? 403 : wrong.status);
  }

  const challenge = randomBytes(32).toString("base64url");
  await q("DELETE FROM passkey_challenges WHERE expires < $1", [Date.now()]);
  await q("INSERT INTO passkey_challenges (challenge, user_id, expires) VALUES ($1, $2, $3)", [challenge, user?.id ?? null, Date.now() + TTL_MS]);
  return Response.json({ challenge, user: user && { id: user.id, phone: user.phone, name: user.name } });
}
