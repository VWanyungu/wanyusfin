import { currentUid } from "@/lib/cards";
import { q } from "@/lib/db";
import { parsePayee } from "@/lib/phone";

const err = (error: string, status: number) => Response.json({ error }, { status });

/** POST saves or renames, DELETE removes: { mode, number, account?, name }. */
async function handle(req: Request, remove: boolean) {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);
  const b = await req.json().catch(() => null);
  const p = parsePayee(b?.mode, b?.number, b?.account, b?.name);
  if (typeof p === "string") return err(p, 400);
  const key = [uid, p.mode, p.number, p.account];
  if (remove) await q("DELETE FROM favourites WHERE user_id = $1 AND mode = $2 AND number = $3 AND account = $4", key);
  else {
    if (!p.name) return err("Enter a nickname", 400);
    await q(
      "INSERT INTO favourites (user_id, mode, number, account, nickname) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (user_id, mode, number, account) DO UPDATE SET nickname = $5",
      [...key, p.name],
    );
  }
  return Response.json({ ok: true });
}

export const POST = (req: Request) => handle(req, false);
export const DELETE = (req: Request) => handle(req, true);
