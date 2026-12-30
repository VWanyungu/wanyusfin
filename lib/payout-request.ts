// Which Daraja payout API each way of paying uses. Pure, so lib/payout.test.mjs can load it with plain Node.
import type { Payee } from "./phone";

type Config = { initiator: string; credential: string; shortcode: string; originatorId: string; resultUrl: string; timeoutUrl: string };

export function payoutRequest(p: Payee, amount: number, c: Config) {
  const common = { SecurityCredential: c.credential, Amount: amount, PartyA: c.shortcode, Remarks: "Payment", QueueTimeOutURL: c.timeoutUrl, ResultURL: c.resultUrl };
  if (p.mode === "send" || p.mode === "pochi")
    return {
      path: p.mode === "send" ? "/mpesa/b2c/v3/paymentrequest" : "/mpesa/b2pochi/v1/paymentrequest",
      body: {
        ...common,
        OriginatorConversationID: c.originatorId,
        InitiatorName: c.initiator,
        CommandID: p.mode === "send" ? "BusinessPayment" : "BusinessPayToPochi",
        PartyB: p.number.replace("+", ""),
      },
    };
  return {
    path: "/mpesa/b2b/v1/paymentrequest",
    body: {
      ...common,
      Initiator: c.initiator,
      CommandID: p.mode === "till" ? "BusinessBuyGoods" : "BusinessPayBill",
      SenderIdentifierType: "4",
      RecieverIdentifierType: "4", // Daraja's spelling
      PartyB: p.number,
      AccountReference: p.account || "Wanyus", // tills have none, and Daraja expects one
    },
  };
}

/** Ask how an earlier payout went, by its OriginatorConversationID. The answer arrives at `resultUrl`. */
export function statusRequest(originalId: string, c: Omit<Config, "originatorId">) {
  return {
    path: "/mpesa/transactionstatus/v1/query",
    body: {
      Initiator: c.initiator,
      SecurityCredential: c.credential,
      CommandID: "TransactionStatusQuery",
      OriginalConversationID: originalId,
      PartyA: c.shortcode,
      IdentifierType: "4",
      Remarks: "Status check",
      Occasion: "Payout",
      QueueTimeOutURL: c.timeoutUrl,
      ResultURL: c.resultUrl,
    },
  };
}

/** M-Pesa's own reason, with the code to look up: "The initiator information is invalid (code 2001)." */
export function mpesaReason(text: unknown, code?: unknown, id?: unknown) {
  const refs = [code != null && `code ${code}`, id && `M-Pesa ID ${id}`].filter(Boolean).join(", ");
  return `${String(text || "M-Pesa gave no reason").trim().replace(/\.$/, "")}${refs && ` (${refs})`}.`;
}

/** Why a payout's Result says it failed. */
export function payoutProblem(r: { ResultCode?: unknown; ResultDesc?: unknown; TransactionID?: unknown }) {
  const reason = mpesaReason(r.ResultDesc, r.ResultCode, r.TransactionID);
  return String(r.ResultCode) === "1" ? `${reason} This is the paybill's own M-Pesa balance, not your card.` : reason;
}

/** What a status query's Result says about the payment. Anything unclear stays "pending": never refund on a guess. */
export function statusOutcome(result: { ResultCode?: unknown; ResultDesc?: unknown; ResultParameters?: { ResultParameter?: unknown } }) {
  const params = [result.ResultParameters?.ResultParameter ?? []].flat() as { Key?: string; Value?: unknown }[];
  const get = (key: string) => params.find((p) => p.Key === key)?.Value;
  const state = String(result.ResultCode) === "0" ? String(get("TransactionStatus")) : "";
  const outcome = state === "Completed" ? "completed" : ["Failed", "Cancelled", "Declined", "Expired"].includes(state) ? "failed" : "pending";
  const problem =
    outcome === "completed" ? null
    : state ? `M-Pesa lists this payment as ${mpesaReason([get("TransactionStatus") ?? "unknown", get("TransactionReason")].filter(Boolean).join(": "))}`
    : `M-Pesa could not say how this payment went: ${mpesaReason(result.ResultDesc, result.ResultCode)}`;
  return { outcome: outcome as "completed" | "failed" | "pending", receipt: outcome === "completed" ? String(get("ReceiptNo") ?? "") || null : null, problem };
}
