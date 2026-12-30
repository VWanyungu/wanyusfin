import { noteProblem, settlePayout, signedByUs } from "@/lib/payout";
import { payoutProblem, statusOutcome } from "@/lib/payout-request";

/** Daraja's payout result, or its answer to a status query (&query=1). Only URLs we signed are believed. */
export async function POST(req: Request) {
  const query = new URL(req.url).searchParams;
  const id = Number(query.get("id"));
  if (!Number.isSafeInteger(id) || !signedByUs(id, query.get("sig") ?? "")) return new Response(null, { status: 403 });

  const result = (await req.json().catch(() => null))?.Result;
  // A queue timeout does not say whether the money moved, so the payment stays pending.
  if (query.has("timeout") || result?.ResultCode === undefined) {
    console.error("Payout still pending:", id, result);
    await noteProblem(id, "M-Pesa took too long to process the request and has not said whether the money moved.");
  } else if (query.has("query")) {
    // Here ResultCode is about the query itself; the payment's state is inside the parameters.
    const { outcome, receipt, problem } = statusOutcome(result);
    if (outcome === "pending") {
      console.error("Status query unresolved:", id, result.ResultCode, result.ResultDesc);
      await noteProblem(id, problem!);
    } else await settlePayout(id, outcome === "completed", receipt, problem);
  } else {
    const ok = String(result.ResultCode) === "0";
    if (!ok) console.error("Payout failed:", id, result.ResultCode, result.ResultDesc);
    await settlePayout(id, ok, ok ? (result.TransactionID ?? null) : null, ok ? null : payoutProblem(result));
  }
  return Response.json({ ResultCode: 0, ResultDesc: "Accepted" });
}
