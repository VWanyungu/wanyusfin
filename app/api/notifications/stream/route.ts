import { setTimeout as sleep } from "node:timers/promises";
import { currentUid } from "@/lib/cards";
import { listNotifications } from "@/lib/notifications";

const EVERY = 5_000;
// The stream is closed after 5 minutes; EventSource reconnects, which checks the session again.
const ROUNDS = 60;

/**
 * Server-Sent Events: the user's notification list, sent on connect and whenever it changes.
 * shortcut: each open tab polls the database every 5s; move to Postgres LISTEN/NOTIFY when that load shows.
 */
export async function GET(req: Request) {
  const uid = await currentUid();
  if (!uid) return Response.json({ error: "Not signed in" }, { status: 401 });

  const encoder = new TextEncoder();
  let last = "";
  let round = 0;
  const body = new ReadableStream<Uint8Array>({
    async pull(c) {
      try {
        if (round) await sleep(EVERY, undefined, { signal: req.signal });
        if (round++ >= ROUNDS) return c.close();
        const list = JSON.stringify(await listNotifications(uid));
        // A comment line when nothing changed keeps proxies from dropping an idle connection.
        c.enqueue(encoder.encode(list === last ? ": ping\n\n" : `data: ${list}\n\n`));
        last = list;
      } catch (e) {
        if (!req.signal.aborted) console.error("Notification stream failed:", e);
        c.close();
      }
    },
  });
  return new Response(body, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" },
  });
}
