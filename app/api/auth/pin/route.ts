import { cookies } from "next/headers";
import { q } from "@/lib/db";
import { isWeakPin } from "@/lib/phone";
import { COOKIE, cookieOptions, createSession, readSession } from "@/lib/session";
import { hashSecret } from "@/lib/store";

const err = (error: string, status: number) => Response.json({ error }, { status });

/** Set the PIN right after phone verification (once per account). */
export async function POST(req: Request) {
  const jar = await cookies();
  const session = readSession(jar.get(COOKIE)?.value);
  if (!session) return err("Not signed in", 401);

  const b = await req.json().catch(() => null);
  const pin = String(b?.pin);
  if (isWeakPin(pin)) return err("Choose a PIN without repeated or sequential digits", 400);

  const [user] = await q<{ id: string; pin_hash: string | null }>("SELECT id, pin_hash FROM users WHERE id = $1", [session.uid]);
  if (!user) return err("Not signed in", 401);
  // IS NULL in the UPDATE keeps two parallel requests from both setting a PIN.
  const set = await q("UPDATE users SET pin_hash = $2 WHERE id = $1 AND pin_hash IS NULL RETURNING id", [user.id, hashSecret(pin)]);
  if (user.pin_hash || !set.length) return err("PIN already set", 409);

  jar.set(COOKIE, createSession(user.id, "full"), cookieOptions);
  return Response.json({ ok: true });
}
