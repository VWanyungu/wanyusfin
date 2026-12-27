// Safaricom Daraja: STK push (money in), its status query, and payouts (money out). Server only.
import { payoutRequest, statusRequest } from "./payout-request";
import type { Payee } from "./phone";

function env(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set`);
  return v;
}

async function accessToken() {
  const auth = Buffer.from(`${env("MPESA_CONSUMER_KEY")}:${env("MPESA_CONSUMER_SECRET")}`).toString("base64");
  // shortcut: a new token per call. Cache it (valid 1 hour) if Safaricom starts rate limiting.
  const token = await fetch(`${env("MPESA_BASE_URL")}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
    signal: AbortSignal.timeout(15_000),
  });
  if (!token.ok) throw new Error(`M-Pesa sign-in failed (${token.status})`);
  return ((await token.json()) as { access_token: string }).access_token;
}

const post = (path: string, access_token: string, body: object) =>
  fetch(`${env("MPESA_BASE_URL")}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });

async function daraja(path: string, body: object) {
  const access_token = await accessToken();

  // yyyyMMddHHmmss in Nairobi (UTC+3, no daylight saving).
  const Timestamp = new Date(Date.now() + 3 * 3_600_000).toISOString().replace(/\D/g, "").slice(0, 14);
  const BusinessShortCode = env("MPESA_SHORTCODE");
  const Password = Buffer.from(BusinessShortCode + env("MPESA_PASSKEY") + Timestamp).toString("base64");

  const res = await post(path, access_token, { BusinessShortCode, Password, Timestamp, ...body });
  return (await res.json()) as Record<string, string | undefined>;
}

/** Prompt `phone` (2547XXXXXXXX) to pay `amount`. Returns the id used to check on it. */
export async function stkPush(phone: string, amount: number, account: string) {
  const r = await daraja("/mpesa/stkpush/v1/processrequest", {
    TransactionType: "CustomerPayBillOnline",
    Amount: amount,
    PartyA: phone,
    PartyB: env("MPESA_SHORTCODE"),
    PhoneNumber: phone,
    CallBackURL: env("MPESA_CALLBACK_URL"),
    AccountReference: account.slice(0, 12),
    TransactionDesc: "Add money",
  });
  if (r.ResponseCode !== "0" || !r.CheckoutRequestID) throw new Error(r.errorMessage ?? r.ResponseDescription ?? "M-Pesa rejected the request");
  return r.CheckoutRequestID;
}

/** Ask Safaricom how a push went. "pending" until the user answers the prompt. */
export async function stkQuery(checkoutId: string) {
  const r = await daraja("/mpesa/stkpushquery/v1/query", { CheckoutRequestID: checkoutId });
  // While processing, Daraja answers with an errorCode (no ResultCode) or ResultCode 4999.
  if (r.ResultCode === undefined || r.ResultCode === "4999") return { status: "pending" as const, message: "" };
  return { status: r.ResultCode === "0" ? ("completed" as const) : ("failed" as const), message: r.ResultDesc ?? "" };
}

type ResultUrl = (timeout?: boolean) => string;

const payoutConfig = (resultUrl: ResultUrl) => ({
  initiator: env("MPESA_INITIATOR"),
  credential: env("MPESA_SECURITY_CREDENTIAL"),
  shortcode: env("MPESA_PAYOUT_SHORTCODE"),
  resultUrl: resultUrl(),
  timeoutUrl: resultUrl(true),
});

/** "rejected" = Daraja certainly did not take the request. "unknown" = it may have. */
type Sent = { state: "accepted" | "rejected" | "unknown"; originatorId?: string };

async function submit(build: () => { path: string; body: object }): Promise<Sent> {
  let token: string;
  let request: ReturnType<typeof build>;
  try {
    request = build();
    token = await accessToken();
  } catch (e) {
    console.error("Daraja request not sent:", e);
    return { state: "rejected" };
  }
  try {
    const res = await post(request.path, token, request.body);
    const r = (await res.json()) as Record<string, string | undefined>;
    if (r.ResponseCode === "0") return { state: "accepted", originatorId: r.OriginatorConversationID };
    console.error("Daraja refused:", res.status, r);
    return { state: r.ResponseCode || (res.status < 500 && r.errorCode) ? "rejected" : "unknown" };
  } catch (e) {
    console.error("Daraja outcome unknown:", e);
    return { state: "unknown" };
  }
}

/** Ask Daraja to pay `payee`. The final outcome arrives later at `resultUrl`; do not refund unless "rejected". */
export const payout = (payee: Payee, amount: number, originatorId: string, resultUrl: ResultUrl) =>
  submit(() => payoutRequest(payee, amount, { ...payoutConfig(resultUrl), originatorId }));

/** Ask how the payout known as `originatorId` went. The answer arrives at `resultUrl`. */
export const payoutStatus = (originatorId: string, resultUrl: ResultUrl) => submit(() => statusRequest(originatorId, payoutConfig(resultUrl)));
