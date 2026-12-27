import { cookies } from "next/headers";
import { q } from "@/lib/db";
import { checkPin } from "@/lib/pin";
import { COOKIE, cookieOptions, createSession } from "@/lib/session";

const err = (error: string, status: number) => Response.json({ error }, { status });

/** Log in with phone (+254…) and 4-digit PIN. */
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const phone = String(b?.phone);
  const pin = String(b?.pin);

  const [user] = await q<{ id: string; name: string | null; pin_hash: string | null; locked_until: number }>(
    "SELECT id, name, pin_hash, locked_until FROM users WHERE phone = $1",
    [phone],
  );
  const refused = await checkPin(user, pin, "Incorrect phone number or PIN");
  if (refused) return err(refused.error, refused.status);

  (await cookies()).set(COOKIE, createSession(user!.id, "full"), cookieOptions);
  return Response.json({ ok: true, name: user!.name });
}
