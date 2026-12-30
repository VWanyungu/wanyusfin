import { randomUUID } from "node:crypto";
import { currentUid, sendMoney } from "@/lib/cards";
import { q } from "@/lib/db";
import { dispatch } from "@/lib/payout";
import { byPhone, parsePayee } from "@/lib/phone";
import { checkPin, type PinUser } from "@/lib/pin";

const err = (error: string, status: number) => Response.json({ error }, { status });

/** Pay from a card: { from: "<card id>" | "unallocated", mode, number, account?, name?, amount, pin }. */
export async function POST(req: Request) {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);

  const b = await req.json().catch(() => null);
  const payee = parsePayee(b?.mode, b?.number, b?.account, b?.name);
  const amount = b?.amount;
  if (typeof payee === "string") return err(payee, 400);
  if (!Number.isInteger(amount) || amount < 1 || amount > 250_000) return err("Enter an amount from 1 to 250,000", 400);
  if (byPhone(payee.mode) && amount < 10) return err("M-Pesa sends KES 10 or more", 400);
  if (typeof b?.from !== "string") return err("Pick where to pay from", 400);

  const [user] = await q<PinUser>("SELECT id, pin_hash, locked_until FROM users WHERE id = $1", [uid]);
  const wrong = await checkPin(user, String(b.pin), "Incorrect PIN");
  // 403, not 401: a mistyped PIN must not read as "signed out".
  if (wrong) return err(wrong.error, wrong.status === 401 ? 403 : wrong.status);

  const paid = await sendMoney(uid, b.from, payee, amount);
  if (typeof paid === "string") return err(paid, 400);

  const refused = await dispatch(paid.id, payee, amount, randomUUID());
  if (refused) return err(`${refused} Your money was returned.`, 502);
  return Response.json({ id: paid.id });
}

/** How did payment ?id= go? */
export async function GET(req: Request) {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);
  const id = Number(new URL(req.url).searchParams.get("id"));
  const [row] = Number.isSafeInteger(id) ? await q("SELECT status, reference, problem FROM transactions WHERE id = $1 AND user_id = $2", [id, uid]) : [];
  return row ? Response.json(row) : err("Not found", 404);
}
