import { currentUid } from "@/lib/cards";
import { q } from "@/lib/db";
import { checkPin, type PinUser } from "@/lib/pin";
import { parseSchedule } from "@/lib/schedules";

const err = (error: string, status: number) => Response.json({ error }, { status });

/** Create, or with `id` replace, a schedule: { mode, number, account?, name?, amount, from, repeat, every, date, ends?, fallback, remind, pin }. */
export async function POST(req: Request) {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);
  const b = (await req.json().catch(() => null)) ?? {};
  const values = await parseSchedule(uid, b);
  if (typeof values === "string") return err(values, 400);

  // The PIN here authorizes every future run.
  const [user] = await q<PinUser>("SELECT id, pin_hash, locked_until FROM users WHERE id = $1", [uid]);
  const wrong = await checkPin(user, String(b.pin), "Incorrect PIN");
  // 403, not 401: a mistyped PIN must not read as "signed out".
  if (wrong) return err(wrong.error, wrong.status === 401 ? 403 : wrong.status);

  if (b.id === undefined) {
    await q("INSERT INTO schedules (user_id, mode, number, account, name, amount, card_id, repeat, day, next_date, fallback, every, ends, remind) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)", [uid, ...values]);
    return Response.json({ ok: true });
  }
  const rows = Number.isSafeInteger(b.id)
    ? await q("UPDATE schedules SET mode = $3, number = $4, account = $5, name = $6, amount = $7, card_id = $8, repeat = $9, day = $10, next_date = $11, fallback = $12, every = $13, ends = $14, remind = $15, note = NULL WHERE user_id = $1 AND id = $2 RETURNING id", [uid, b.id, ...values])
    : [];
  return rows.length ? Response.json({ ok: true }) : err("Schedule not found", 404);
}
