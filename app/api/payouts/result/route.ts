import { settlePayout, signedByUs } from "@/lib/payout";
import { statusOutcome } from "@/lib/payout-request";

/** Daraja's payout result, or its answer to a status query (&query=1). Only URLs we signed are believed. */
export async function POST(req: Request) {
  const query = new URL(req.url).searchParams;
  const id = Number(query.get("id"));
  if (!Number.isSafeInteger(id) || !signedByUs(id, query.get("sig") ?? "")) return new Response(null, { status: 403 });

  const result = (await req.json().catch(() => null))?.Result;
  // A queue timeout does not say whether the money moved, so the payment stays pending.
  if (query.has("timeout") || result?.ResultCode === undefined) console.error("Payout still pending:", id, result);
  else if (query.has("query")) {
    // Here ResultCode is about the query itself; the payment's state is inside the parameters.
    const { outcome, receipt } = statusOutcome(result);
    if (outcome === "pending") console.error("Status query unresolved:", id, result.ResultCode, result.ResultDesc);
    else await settlePayout(id, outcome === "completed", receipt);
  } else {
    const ok = String(result.ResultCode) === "0";
    if (!ok) console.error("Payout failed:", id, result.ResultCode, result.ResultDesc);
    await settlePayout(id, ok, ok ? (result.TransactionID ?? null) : null);
  }
  return Response.json({ ResultCode: 0, ResultDesc: "Accepted" });
}
