import { settle } from "@/lib/deposit";

/**
 * Safaricom's STK result. Anyone can POST here, so the body only says which request to check:
 * settle() asks Safaricom for the real outcome.
 */
export async function POST(req: Request) {
  const id = (await req.json().catch(() => null))?.Body?.stkCallback?.CheckoutRequestID;
  if (typeof id === "string") await settle(id).catch((e) => console.error("STK callback failed:", e));
  return Response.json({ ResultCode: 0, ResultDesc: "Accepted" });
}
