import { pullDeposits } from "@/lib/deposit";
import { checkPending } from "@/lib/payout";
import { runDue } from "@/lib/schedules";

/** Finds direct paybill deposits, and is the only thing that makes scheduled payments run. Cron, every few minutes: GET with "Authorization: Bearer <CRON_SECRET>". */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response(null, { status: 401 });
  // Deposits first, so today's money can pay today's bills. A failure here must not stop those payments.
  const deposits = await pullDeposits().catch((e) => {
    console.error("Paybill poll failed:", e);
    return null;
  });
  return Response.json({ deposits, paid: await runDue(), checked: await checkPending() });
}
