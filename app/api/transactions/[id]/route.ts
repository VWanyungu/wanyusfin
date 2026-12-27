import { activityDetail, fullDate, kes, time } from "@/lib/activity";
import { currentUid } from "@/lib/cards";
import { q } from "@/lib/db";
import { attachment, CATEGORIES, toPdf } from "@/lib/statement";

const err = (error: string, status: number) => Response.json({ error }, { status });
type Ctx = { params: Promise<{ id: string }> };

/** The caller's own transaction, or the response that says why not. */
async function mine({ params }: Ctx) {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);
  const id = Number((await params).id);
  const t = Number.isSafeInteger(id) ? await activityDetail(uid, id) : null;
  return t ? { uid, t } : err("Transaction not found", 404);
}

/** The receipt, as a PDF. */
export async function GET(_req: Request, ctx: Ctx) {
  const found = await mine(ctx);
  if (found instanceof Response) return found;
  const { t } = found;
  const rows: [string, string | null | undefined][] = [
    ["Title", t.title],
    ["Amount", `KES ${kes(Math.abs(t.amount))}`],
    ["Fee", t.fee ? `KES ${kes(t.fee)}` : null],
    ["Status", t.status],
    ["Date", `${fullDate(t.created_at)} ${time(t.created_at)}`],
    ["Method", t.method],
    ["Card", t.card_name],
    ["Paid to", t.counterparty_detail],
    ["Account", t.account],
    ["Reference", t.reference],
  ];
  const lines = ["Wanyus FinApp receipt", "", ...rows.filter(([, v]) => v).map(([k, v]) => `${k.padEnd(12)}${v}`)];
  return attachment(new Uint8Array(toPdf(lines)), `receipt-${t.id}.pdf`, "application/pdf");
}

/** Body: { category } or { note }. An empty note clears it. */
export async function PATCH(req: Request, ctx: Ctx) {
  const found = await mine(ctx);
  if (found instanceof Response) return found;
  const b = await req.json().catch(() => null);
  if (CATEGORIES.includes(b?.category)) {
    await q("UPDATE transactions SET category = $3 WHERE user_id = $1 AND id = $2", [found.uid, found.t.id, b.category]);
  } else if (typeof b?.note === "string" && b.note.trim().length <= 140) {
    await q("UPDATE transactions SET note = $3 WHERE user_id = $1 AND id = $2", [found.uid, found.t.id, b.note.trim() || null]);
  } else return err("Nothing to change", 400);
  return Response.json({ ok: true });
}

/** Body: { message }. Saves a problem report. */
export async function POST(req: Request, ctx: Ctx) {
  const found = await mine(ctx);
  if (found instanceof Response) return found;
  const message = (await req.json().catch(() => null))?.message;
  if (typeof message !== "string" || !message.trim() || message.length > 500) return err("Describe the problem in up to 500 characters", 400);
  await q("INSERT INTO problem_reports (user_id, transaction_id, message) VALUES ($1, $2, $3)", [found.uid, found.t.id, message.trim()]);
  return Response.json({ ok: true });
}
