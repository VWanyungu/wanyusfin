import { currentUid } from "@/lib/cards";
import { q } from "@/lib/db";
import { isPublicKey, readCeremony } from "@/lib/webauthn";

const err = (error: string, status: number) => Response.json({ error }, { status });
const bytes = (v: unknown) => Buffer.from(String(v), "base64url");

/** Turn biometrics on for this device: { id, publicKey, clientData, authData }. */
export async function POST(req: Request) {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);
  const b = await req.json().catch(() => null);
  const id = String(b?.id ?? "");
  const publicKey = bytes(b?.publicKey);
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  const challenge = readCeremony(bytes(b?.clientData), bytes(b?.authData), "webauthn.create", host);
  if (!id || id.length > 1400 || !challenge || !isPublicKey(publicKey)) return err("Could not set up biometrics", 400);

  const used = await q("DELETE FROM passkey_challenges WHERE challenge = $1 AND user_id = $2 AND expires >= $3 RETURNING 1", [challenge, uid, Date.now()]);
  if (!used.length) return err("That took too long. Try again.", 400);

  await q("INSERT INTO passkeys (id, user_id, public_key) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING", [id, uid, publicKey.toString("base64url")]);
  return Response.json({ ok: true });
}

/** Turn biometrics off for this device: { id }. */
export async function DELETE(req: Request) {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);
  const b = await req.json().catch(() => null);
  await q("DELETE FROM passkeys WHERE id = $1 AND user_id = $2", [String(b?.id), uid]);
  return Response.json({ ok: true });
}
