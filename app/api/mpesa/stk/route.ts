import { currentUid } from "@/lib/cards";
import { q } from "@/lib/db";
import { settle } from "@/lib/deposit";
import { stkPush } from "@/lib/mpesa";

const err = (error: string, status: number) => Response.json({ error }, { status });

/** Send an STK push: { phone, amount, account }. */
export async function POST(req: Request) {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);

  const b = await req.json().catch(() => null);
  const phone = String(b?.phone).replace(/\D/g, "").replace(/^0/, "254");
  const amount = b?.amount;
  const account = typeof b?.account === "string" ? b.account.trim() : "";
  if (!/^254[17]\d{8}$/.test(phone)) return err("Enter a Safaricom number", 400);
  if (!Number.isInteger(amount) || amount < 1 || amount > 250_000) return err("Enter an amount from 1 to 250,000", 400);
  if (!account || account.length > 12) return err("Enter the account name", 400);

  try {
    const id = await stkPush(phone, amount, account);
    await q("INSERT INTO mpesa_requests (checkout_id, user_id, amount, account) VALUES ($1, $2, $3, $4)", [id, uid, amount, account]);
    return Response.json({ id });
  } catch (e) {
    console.error("STK push failed:", e);
    return err("M-Pesa did not accept the request. Try again.", 502);
  }
}

/** How did push ?id= go? Credits the money the first time Safaricom says it was paid. */
export async function GET(req: Request) {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!(await q("SELECT 1 FROM mpesa_requests WHERE checkout_id = $1 AND user_id = $2", [id, uid])).length) return err("Not found", 404);
  try {
    return Response.json(await settle(id));
  } catch (e) {
    console.error("STK status check failed:", e);
    return Response.json({ status: "pending" }); // the caller polls again
  }
}
