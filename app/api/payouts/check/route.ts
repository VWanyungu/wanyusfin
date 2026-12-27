import { checkPending } from "@/lib/payout";
import { runDue } from "@/lib/schedules";

/** The only thing that makes scheduled payments run. Cron, every few minutes: GET with "Authorization: Bearer <CRON_SECRET>". */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response(null, { status: 401 });
  return Response.json({ paid: await runDue(), checked: await checkPending() });
}
