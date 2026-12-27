import { currentUid } from "@/lib/cards";
import { q } from "@/lib/db";
import { rollForward, today } from "@/lib/schedule-date";
import { getSchedule } from "@/lib/schedules";

const err = (error: string, status: number) => Response.json({ error }, { status });

/** Body: { paused: boolean }. Resuming moves a past date forward so nothing overdue fires by surprise. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);
  const paused = (await req.json().catch(() => null))?.paused;
  if (typeof paused !== "boolean") return err("Pause or resume?", 400);
  const s = await getSchedule(uid, Number((await params).id));
  if (!s) return err("Schedule not found", 404);
  const next = !paused && s.nextDate ? rollForward(s.nextDate, s, today()) : s.nextDate;
  await q("UPDATE schedules SET paused = $3, next_date = $4 WHERE user_id = $1 AND id = $2", [uid, s.id, paused, next]);
  return Response.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);
  const id = Number((await params).id);
  const rows = Number.isSafeInteger(id) ? await q("DELETE FROM schedules WHERE user_id = $1 AND id = $2 RETURNING id", [uid, id]) : [];
  return rows.length ? Response.json({ ok: true }) : err("Schedule not found", 404);
}
