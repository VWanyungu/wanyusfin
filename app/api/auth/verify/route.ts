import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { q } from "@/lib/db";
import { COOKIE, cookieOptions, createSession } from "@/lib/session";
import { hashOtp } from "@/lib/store";

const err = (error: string, status: number) => Response.json({ error }, { status });

/** Check the SMS code, create the account if new, and start a "needs PIN" session. */
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const phone = String(b?.phone);
  const code = String(b?.code);

  const [otp] = await q<{ hash: string; expires: number; attempts: number }>("SELECT hash, expires, attempts FROM otps WHERE phone = $1", [phone]);
  if (!otp || otp.expires < Date.now()) return err("Code expired. Request a new one.", 400);
  if (otp.attempts >= 5) return err("Too many wrong codes. Request a new one.", 429);
  if (hashOtp(phone, code) !== otp.hash) {
    await q("UPDATE otps SET attempts = attempts + 1 WHERE phone = $1", [phone]);
    return err("Incorrect code", 400);
  }

  // Returns the existing row for a half-finished sign-up, so it resumes at the PIN step.
  const [user] = await q<{ id: string; pin_hash: string | null }>(
    "INSERT INTO users (id, phone) VALUES ($1, $2) ON CONFLICT (phone) DO UPDATE SET phone = users.phone RETURNING id, pin_hash",
    [`u_${randomUUID()}`, phone],
  );
  if (user.pin_hash) return err("This number already has an account. Log in instead.", 409);
  await q("DELETE FROM otps WHERE phone = $1", [phone]);

  (await cookies()).set(COOKIE, createSession(user.id, "pin"), cookieOptions);
  return Response.json({ ok: true });
}
