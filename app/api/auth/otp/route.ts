import { randomInt } from "node:crypto";
import { q } from "@/lib/db";
import { normalizePhone } from "@/lib/phone";
import { hashOtp } from "@/lib/store";

const err = (error: string, status: number) => Response.json({ error }, { status });

/** Start sign-up: text a 6-digit code to the number. */
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const phone = normalizePhone(String(b?.dial), String(b?.number));
  if (!phone) return err("Enter a valid phone number", 400);

  const [user] = await q<{ pin_hash: string | null }>("SELECT pin_hash FROM users WHERE phone = $1", [phone]);
  if (user?.pin_hash) return err("This number already has an account. Log in instead.", 409);
  const [prev] = await q<{ sent_at: number }>("SELECT sent_at FROM otps WHERE phone = $1", [phone]);
  if (prev && Date.now() - prev.sent_at < 30_000) return err("Please wait before requesting another code", 429);

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const now = Date.now();
  await q("DELETE FROM otps WHERE expires < $1", [now]);
  await q(
    "INSERT INTO otps (phone, hash, sent_at, expires, attempts) VALUES ($1, $2, $3, $4, 0) ON CONFLICT (phone) DO UPDATE SET hash = EXCLUDED.hash, sent_at = EXCLUDED.sent_at, expires = EXCLUDED.expires, attempts = 0",
    [phone, hashOtp(phone, code), now, now + 10 * 60_000],
  );

  // shortcut: no SMS provider wired up, so the code goes to the server log and (dev only) the response. Plug one in before production.
  console.log(`[otp] ${phone} -> ${code}`);
  return Response.json({ phone, ...(process.env.NODE_ENV !== "production" && { devCode: code }) });
}
