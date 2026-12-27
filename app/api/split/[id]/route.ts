import { currentUid } from "@/lib/cards";
import { q } from "@/lib/db";

const err = (error: string, status: number) => Response.json({ error }, { status });
type Ctx = { params: Promise<{ id: string }> };

/** Body: { paused: boolean }. */
export async function PATCH(req: Request, { params }: Ctx) {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);
  const paused = (await req.json().catch(() => null))?.paused;
  if (typeof paused !== "boolean") return err("Pause or resume?", 400);
  const id = Number((await params).id);
  const rows = Number.isSafeInteger(id) ? await q("UPDATE split_rules SET paused = $3 WHERE user_id = $1 AND id = $2 RETURNING id", [uid, id, paused]) : [];
  return rows.length ? Response.json({ ok: true }) : err("Rule not found", 404);
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);
  const id = Number((await params).id);
  const rows = Number.isSafeInteger(id) ? await q("DELETE FROM split_rules WHERE user_id = $1 AND id = $2 RETURNING id", [uid, id]) : [];
  return rows.length ? Response.json({ ok: true }) : err("Rule not found", 404);
}
