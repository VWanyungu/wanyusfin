// Safaricom Daraja: STK push (money in), its status query, and payouts (money out). Server only.
import { mpesaReason, payoutRequest, statusRequest } from "./payout-request";
import { STK_ACCOUNT } from "./paybill";
import type { Payee } from "./phone";

function env(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set`);
  return v;
}

/** An error's text plus its cause: fetch only says "fetch failed", and hides the real reason in there. */
export function why(e: unknown) {
  const { message, cause } = e as { message?: string; cause?: { message?: string; code?: string } };
  return [message ?? String(e), cause?.message || cause?.code].filter(Boolean).join(": ");
}

/** Daraja's JSON. A gateway error page is not JSON, so the error says what came instead. */
async function read(res: Response) {
  const text = await res.text();
  try {
    return JSON.parse(text) as Record<string, string | undefined>;
  } catch {
    throw new Error(`M-Pesa answered ${res.status} ${res.statusText}: ${text.slice(0, 200) || "nothing"}`);
  }
}

async function accessToken() {
  const auth = Buffer.from(`${env("MPESA_CONSUMER_KEY")}:${env("MPESA_CONSUMER_SECRET")}`).toString("base64");
  // shortcut: a new token per call. Cache it (valid 1 hour) if Safaricom starts rate limiting.
  const token = await fetch(`${env("MPESA_BASE_URL")}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
    signal: AbortSignal.timeout(15_000),
  });
  if (!token.ok) throw new Error(`M-Pesa sign-in failed (${token.status}): ${(await token.text()).slice(0, 200) || "no reason given"}`);
  return ((await token.json()) as { access_token: string }).access_token;
}

const post = (path: string, access_token: string, body: object) =>
  fetch(`${env("MPESA_BASE_URL")}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });

/** "yyyy-MM-dd HH:mm:ss" in Nairobi (UTC+3, no daylight saving). */
const nairobi = (hoursAgo = 0) => new Date(Date.now() + (3 - hoursAgo) * 3_600_000).toISOString().slice(0, 19).replace("T", " ");

async function daraja(path: string, body: object) {
  const access_token = await accessToken();

  const Timestamp = nairobi().replace(/\D/g, ""); // yyyyMMddHHmmss
  const BusinessShortCode = env("MPESA_SHORTCODE");
  const Password = Buffer.from(BusinessShortCode + env("MPESA_PASSKEY") + Timestamp).toString("base64");

  const res = await post(path, access_token, { BusinessShortCode, Password, Timestamp, ...body });
  return read(res);
}

/** Prompt `phone` (2547XXXXXXXX) to pay `amount`. Returns the id used to check on it. */
export async function stkPush(phone: string, amount: number) {
  const r = await daraja("/mpesa/stkpush/v1/processrequest", {
    TransactionType: "CustomerPayBillOnline",
    Amount: amount,
    PartyA: phone,
    PartyB: env("MPESA_SHORTCODE"),
    PhoneNumber: phone,
    CallBackURL: env("MPESA_CALLBACK_URL"),
    AccountReference: STK_ACCOUNT,
    TransactionDesc: "Add money",
  });
  if (r.ResponseCode !== "0" || !r.CheckoutRequestID) throw new Error(mpesaReason(r.errorMessage ?? r.ResponseDescription, r.errorCode ?? r.ResponseCode));
  return r.CheckoutRequestID;
}

/** Ask Safaricom how a push went. "pending" until the user answers the prompt. */
export async function stkQuery(checkoutId: string) {
  const r = await daraja("/mpesa/stkpushquery/v1/query", { CheckoutRequestID: checkoutId });
  // While processing, Daraja answers with an errorCode (no ResultCode) or ResultCode 4999.
  if (r.ResultCode === undefined || r.ResultCode === "4999") return { status: "pending" as const, message: mpesaReason(r.errorMessage ?? r.ResultDesc, r.errorCode ?? r.ResultCode) };
  return { status: r.ResultCode === "0" ? ("completed" as const) : ("failed" as const), message: mpesaReason(r.ResultDesc, r.ResultCode) };
}

/** Every customer payment on the paybill in the last `hours` (Safaricom keeps 48), all applications' included. */
export async function pullTransactions(hours: number) {
  const token = await accessToken();
  const range = { ShortCode: env("MPESA_SHORTCODE"), StartDate: nairobi(hours), EndDate: nairobi() };
  const seen = new Map<unknown, Record<string, unknown>>();
  for (let page = 0; page < 50; page++) {
    const res = await post("/pulltransactions/v1/query", token, { ...range, OffSetValue: String(seen.size) });
    const r = await res.json();
    if (r.ResponseCode === "1001") return [...seen.values()]; // no (more) records
    if (r.ResponseCode !== "1000") throw new Error(`Pull refused (${res.status}): ${r.ResponseMessage ?? r.errorMessage}`);
    const before = seen.size;
    // The rows come nested in extra arrays: [[{…}]].
    for (const row of [r.Response].flat(3)) if (row?.transactionId) seen.set(row.transactionId, row);
    if (seen.size === before) {
      if (!before) console.error("Pull answered without rows we can read. Fields:", Object.keys(r));
      return [...seen.values()];
    }
  }
  console.error("Pull stopped after 50 pages; later payments were not read.");
  return [...seen.values()];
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
type Sent = { state: "accepted"; originatorId?: string } | { state: "unknown" | "rejected"; error: string; originatorId?: undefined };

async function submit(build: () => { path: string; body: object }): Promise<Sent> {
  let token: string;
  let request: ReturnType<typeof build>;
  try {
    request = build();
  } catch (e) {
    console.error("Daraja request not sent:", e);
    return { state: "rejected", error: `Payouts are not set up on this server: ${why(e)}.` };
  }
  try {
    token = await accessToken();
  } catch (e) {
    console.error("Daraja request not sent:", e);
    return { state: "rejected", error: `Could not sign in to M-Pesa: ${why(e)}.` };
  }
  try {
    const res = await post(request.path, token, request.body);
    const r = await read(res);
    if (r.ResponseCode === "0") return { state: "accepted", originatorId: r.OriginatorConversationID };
    console.error("Daraja refused:", res.status, r);
    const reason = mpesaReason(r.errorMessage ?? r.ResponseDescription, r.errorCode ?? r.ResponseCode ?? `HTTP ${res.status}`);
    if (r.ResponseCode || (res.status < 500 && r.errorCode)) return { state: "rejected", error: `M-Pesa refused: ${reason}` };
    return { state: "unknown", error: `M-Pesa gave an unclear answer: ${reason}` };
  } catch (e) {
    console.error("Daraja outcome unknown:", e);
    return { state: "unknown", error: `No clear answer from M-Pesa: ${why(e)}.` };
  }
}

/** Ask Daraja to pay `payee`. The final outcome arrives later at `resultUrl`; do not refund unless "rejected". */
export const payout = (payee: Payee, amount: number, originatorId: string, resultUrl: ResultUrl) =>
  submit(() => payoutRequest(payee, amount, { ...payoutConfig(resultUrl), originatorId }));

/** Ask how the payout known as `originatorId` went. The answer arrives at `resultUrl`. */
export const payoutStatus = (originatorId: string, resultUrl: ResultUrl) => submit(() => statusRequest(originatorId, payoutConfig(resultUrl)));
