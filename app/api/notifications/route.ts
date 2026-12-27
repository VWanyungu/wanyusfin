import { currentUid } from "@/lib/cards";
import { q } from "@/lib/db";

const err = (error: string, status: number) => Response.json({ error }, { status });

/** Switch one kind of alert on or off: { kind: "money" | "split" | "bill", on }. */
export async function PATCH(req: Request) {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);
  const b = await req.json().catch(() => null);
  if (!["money", "split", "bill"].includes(b?.kind) || typeof b.on !== "boolean") return err("Invalid setting", 400);
  await q(
    "UPDATE users SET notify_off = CASE WHEN $3 THEN array_remove(notify_off, $2) ELSE array_append(array_remove(notify_off, $2), $2) END WHERE id = $1",
    [uid, b.kind, b.on],
  );
  return Response.json({ ok: true });
}
