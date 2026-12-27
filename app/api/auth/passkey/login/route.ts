import { cookies } from "next/headers";
import { q } from "@/lib/db";
import { COOKIE, cookieOptions, createSession } from "@/lib/session";
import { readCeremony, signedBy } from "@/lib/webauthn";

const err = (error: string, status: number) => Response.json({ error }, { status });
const bytes = (v: unknown) => Buffer.from(String(v), "base64url");

/** Sign in with a passkey instead of the PIN: { id, clientData, authData, signature }. */
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const clientData = bytes(b?.clientData);
  const authData = bytes(b?.authData);
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  const challenge = readCeremony(clientData, authData, "webauthn.get", host);
  if (!challenge) return err("Could not verify. Use your PIN.", 400);

  const used = await q("DELETE FROM passkey_challenges WHERE challenge = $1 AND user_id IS NULL AND expires >= $2 RETURNING 1", [challenge, Date.now()]);
  if (!used.length) return err("That took too long. Try again.", 400);

  const [key] = await q<{ user_id: string; public_key: string }>("SELECT user_id, public_key FROM passkeys WHERE id = $1", [String(b?.id)]);
  // 410: the passkey was removed (signed out from another device), so the client should forget it.
  if (!key) return err("Biometrics was turned off for this device. Use your PIN.", 410);
  if (!signedBy(bytes(key.public_key), clientData, authData, bytes(b?.signature))) return err("Could not verify. Use your PIN.", 401);

  (await cookies()).set(COOKIE, createSession(key.user_id, "full"), cookieOptions);
  return Response.json({ ok: true });
}
