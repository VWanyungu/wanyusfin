import { cookies } from "next/headers";
import { currentUid } from "@/lib/cards";
import { q } from "@/lib/db";
import { COOKIE, cookieOptions, createSession } from "@/lib/session";

export async function POST() {
  (await cookies()).delete(COOKIE);
  return Response.json({ ok: true });
}

/** Sign out every other device: older sessions stop working and this one gets a new token. */
export async function DELETE() {
  const uid = await currentUid();
  if (!uid) return Response.json({ error: "Not signed in" }, { status: 401 });
  await q("UPDATE users SET sessions_from = $2 WHERE id = $1", [uid, Math.floor(Date.now() / 1000)]);
  (await cookies()).set(COOKIE, createSession(uid, "full"), cookieOptions);
  return Response.json({ ok: true });
}
