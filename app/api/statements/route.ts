import { fullDate, kes, statementRows, time, TZ, type StatementParams } from "@/lib/activity";
import { currentUid, listCards } from "@/lib/cards";
import { q } from "@/lib/db";
import { attachment, toCsv, toPdf } from "@/lib/statement";

const err = (error: string, status: number) => Response.json({ error }, { status });
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const day = (v: unknown) => (typeof v === "string" && DAY.test(v) && !Number.isNaN(Date.parse(v)) ? v : null);

/** Body: { format, from, to, card, fees, notes }. Saves the export; GET ?id= builds the file. */
export async function POST(req: Request) {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);
  const b = await req.json().catch(() => null);
  const format = b?.format === "PDF" || b?.format === "CSV" ? b.format : null;
  const from = day(b?.from);
  const to = day(b?.to);
  if (!format || !from || !to) return err("Pick a format and both dates", 400);
  if (from > to) return err("The start date is after the end date", 400);
  const card = b.card ? (await listCards(uid)).find((c) => c.id === b.card) : undefined;
  if (b.card && !card) return err("Card not found", 404);

  const params: StatementParams = { from, to, card: card?.id ?? "", fees: b.fees === true, notes: b.notes === true };
  const count = (await statementRows(uid, params)).length;
  if (!count) return err("No transactions in that period", 400);
  const short = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
  const label = `${short(from)} - ${short(to)} · ${card?.name ?? "All cards"}`;
  const [row] = await q<{ id: number }>("INSERT INTO statement_exports (user_id, label, format, tx_count, params) VALUES ($1, $2, $3, $4, $5) RETURNING id", [uid, label, format, count, params]);
  return Response.json({ id: row.id });
}

export async function GET(req: Request) {
  const uid = await currentUid();
  if (!uid) return err("Not signed in", 401);
  const id = Number(new URL(req.url).searchParams.get("id"));
  const [e] = Number.isSafeInteger(id)
    ? await q<{ label: string; format: "PDF" | "CSV"; params: StatementParams | null }>("SELECT label, format, params FROM statement_exports WHERE user_id = $1 AND id = $2", [uid, id])
    : [];
  if (!e?.params) return err("Export not found", 404);
  const p = e.params;
  const rows = await statementRows(uid, p);
  const name = `statement-${p.from}-to-${p.to}.${e.format.toLowerCase()}`;

  if (e.format === "CSV") {
    const head = ["Date", "Time", "Title", "Card", "Method", "Status", "Reference", "Amount (KES)", ...(p.fees ? ["Fee (KES)"] : []), ...(p.notes ? ["Category", "Note"] : [])];
    const body = rows.map((t) => [fullDate(t.created_at), time(t.created_at), t.title, t.card_name ?? "", t.method ?? "", t.status, t.reference ?? "", t.amount, ...(p.fees ? [t.fee] : []), ...(p.notes ? [t.category ?? "", t.note ?? ""] : [])]);
    // The BOM makes Excel read the file as UTF-8.
    return attachment("\ufeff" + toCsv([head, ...body]), name, "text/csv; charset=utf-8");
  }

  const col = (s: string, n: number) => s.slice(0, n).padEnd(n);
  const line = (date: string, title: string, card: string, method: string, amount: string, fee: string, status: string) =>
    [col(date, 17), col(title, 24), col(card, 12), col(method, 13), amount.padStart(10), ...(p.fees ? [fee.padStart(6)] : []), col(status, 9)].join(" ");
  const lines = ["Wanyus FinApp statement", e.label, "Amounts in KES", "", line("Date", "Title", "Card", "Method", "Amount", "Fee", "Status")];
  for (const t of rows) {
    lines.push(line(`${fullDate(t.created_at)} ${time(t.created_at)}`, t.title, t.card_name ?? "", t.method ?? "", kes(t.amount), kes(t.fee), t.status));
    const extra = p.notes ? [t.category, t.note].filter(Boolean).join(" - ") : "";
    if (extra) lines.push(`${" ".repeat(18)}${extra}`);
  }
  return attachment(new Uint8Array(toPdf(lines)), name, "application/pdf");
}
