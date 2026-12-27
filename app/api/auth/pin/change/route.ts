import { cookies } from "next/headers";
import { currentUid } from "@/lib/cards";
import { q } from "@/lib/db";
import { isWeakPin } from "@/lib/phone";
import { checkPin, type PinUser } from "@/lib/pin";
import { COOKIE, cookieOptions, createSession } from "@/lib/session";
import { hashSecret } from "@/lib/store";

const err = (error: string, status: number) => Response.json({ error }, { status });

/** Change the PIN: { current, pin, keep? }. Other devices are signed out and lose biometrics. */
export async function POST(req: Request) {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);
  const b = await req.json().catch(() => null);
  const pin = String(b?.pin);
  if (isWeakPin(pin)) return err("Choose a PIN without repeated or sequential digits", 400);

  const [user] = await q<PinUser>("SELECT id, pin_hash, locked_until FROM users WHERE id = $1", [uid]);
  const wrong = await checkPin(user, String(b?.current), "Current PIN is incorrect");
  // 403, not 401: a mistyped PIN must not read as "signed out".
  if (wrong) return err(wrong.error, wrong.status === 401 ? 403 : wrong.status);

  await q("DELETE FROM passkeys WHERE user_id = $1 AND id <> $2", [uid, String(b?.keep ?? "")]);
  await q("UPDATE users SET pin_hash = $2, sessions_from = $3 WHERE id = $1", [uid, hashSecret(pin), Math.floor(Date.now() / 1000)]);
  (await cookies()).set(COOKIE, createSession(uid, "full"), cookieOptions);
  return Response.json({ ok: true });
}
