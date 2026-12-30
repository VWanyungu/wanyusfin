import { q } from "./db";
import { listCards } from "./cards";

export const TZ = "Africa/Nairobi";
export const kes = (n: number) => n.toLocaleString("en-KE");

const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: TZ });
export const time = (d: Date) => d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: TZ });
export const fullDate = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });

/** "Today", "Yesterday", else "1 Dec". Reads the clock, so call it after the session check. */
export function dayLabel(at: Date) {
  const now = new Date();
  if (dayKey(at) === dayKey(now)) return "Today";
  if (dayKey(at) === dayKey(new Date(now.getTime() - 864e5))) return "Yesterday";
  return at.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: TZ });
}

export type Kind = "out" | "in" | "split" | "between";
export type Tx = {
  id: number;
  title: string;
  kind: Kind;
  status: "completed" | "pending" | "failed";
  method: string | null;
  amount: number; // KES, negative for money out
  fee: number;
  category: string | null;
  counterparty_detail: string | null;
  account: string | null;
  account_detail: string | null;
  reference: string | null;
  problem: string | null; // why it failed or is stuck
  note: string | null;
  balance_after: number | null;
  created_at: Date;
  card_id: string | null;
  card_name: string | null;
  card_color: number | null;
};

const SELECT = `SELECT t.id, t.title, t.kind, t.status, t.method, t.amount, t.fee, t.category, t.counterparty_detail, t.account, t.account_detail,
  t.reference, t.problem, t.note, t.balance_after, t.created_at, t.card_id, c.name AS card_name, c.color AS card_color
  FROM transactions t LEFT JOIN cards c ON c.user_id = t.user_id AND c.id = t.card_id`;

/** Money in and out show a sign; moves between your own cards do not. */
export const sign = (k: Kind, minus = "-") => (k === "out" ? minus : k === "in" ? "+" : "");

/** Where the money was held: the card, or Unallocated for money in that no card received. */
export const holder = (t: Pick<Tx, "kind" | "card_name">) => t.card_name ?? (t.kind === "in" ? "Unallocated" : null);

export const recentTransactions = (uid: string, limit: number) =>
  q<Tx>(`${SELECT} WHERE t.user_id = $1 ORDER BY t.created_at DESC, t.id DESC LIMIT $2`, [uid, limit]);

export type ActivityFilter = { q: string; card: string; type: string; month: string };

/** Newest first, grouped by day (Nairobi time). Empty filter values match everything. */
export async function activityDays(uid: string, f: ActivityFilter) {
  const rows = await q<Tx>(
    `${SELECT} WHERE t.user_id = $1
       AND ($2 = '' OR strpos(lower(concat_ws(' ', t.title, t.counterparty_detail, t.account, t.reference, t.note, t.category, t.method, c.name)), lower($2)) > 0)
       AND ($3 = '' OR t.card_id = $3 OR t.card_moves ? $3)
       AND ($4 = '' OR t.kind::text = $4)
       AND ($5 = '' OR to_char(t.created_at AT TIME ZONE $6, 'YYYY-MM') = $5)
     ORDER BY t.created_at DESC, t.id DESC LIMIT 60`,
    [uid, f.q, f.card, f.type, f.month, TZ],
  );
  const days: { label: string; rows: Tx[] }[] = [];
  for (const t of rows) {
    const label = dayLabel(t.created_at);
    const last = days[days.length - 1];
    if (last?.label === label) last.rows.push(t);
    else days.push({ label, rows: [t] });
  }
  return days;
}

/** The months that have activity, newest first, as ["2026-12", "Dec 2026"]. */
export async function activityMonths(uid: string) {
  const rows = await q<{ value: string; label: string }>(
    `SELECT DISTINCT to_char(created_at AT TIME ZONE $2, 'YYYY-MM') AS value, to_char(created_at AT TIME ZONE $2, 'Mon YYYY') AS label
     FROM transactions WHERE user_id = $1 ORDER BY value DESC`,
    [uid, TZ],
  );
  return rows.map((r): [string, string] => [r.value, r.label]);
}

/** One card's movements, newest first and grouped by day; `amount` is signed from that card's side. */
export async function cardDays(uid: string, cardId: string) {
  const rows = await q<{ id: number; title: string; method: string | null; amount: number; created_at: Date }>(
    `SELECT id, title, method, COALESCE((card_moves->>$2)::int, amount) AS amount, created_at FROM transactions
     WHERE user_id = $1 AND (card_id = $2 OR card_moves ? $2) AND status <> 'failed' ORDER BY created_at DESC, id DESC LIMIT 60`,
    [uid, cardId],
  );
  const days: { label: string; rows: typeof rows }[] = [];
  for (const t of rows) {
    const label = dayLabel(t.created_at);
    const last = days[days.length - 1];
    if (last?.label === label) last.rows.push(t);
    else days.push({ label, rows: [t] });
  }
  return days;
}

export async function activityDetail(uid: string, id: number) {
  const [t] = await q<Tx>(`${SELECT} WHERE t.user_id = $1 AND t.id = $2`, [uid, id]);
  return t ?? null;
}

export const PERIODS = ["week", "month", "year"] as const;
export type Period = (typeof PERIODS)[number];

export async function insights(uid: string, period: Period) {
  // Each period runs from the start of the current calendar week/month/year, in Nairobi time.
  const since = "t.status <> 'failed' AND (t.created_at AT TIME ZONE $2) >= date_trunc($3, now() AT TIME ZONE $2)";
  // Six weeks, months or years, oldest first. A week is labelled by its Monday.
  const label = { week: "FMDD Mon", month: "Mon", year: "YYYY" }[period];
  const [[totals], buckets, perCard] = await Promise.all([
    q<{ income: number; spending: number }>(
      `SELECT COALESCE(SUM(t.amount) FILTER (WHERE t.kind = 'in'), 0)::int AS income, COALESCE(-SUM(t.amount) FILTER (WHERE t.kind = 'out'), 0)::int AS spending
       FROM transactions t WHERE t.user_id = $1 AND ${since}`,
      [uid, TZ, period],
    ),
    q<{ m: string; inc: number; out: number }>(
      // Order by g.start, not the text label, which would sort alphabetically.
      `SELECT to_char(g.start, $4) AS m, COALESCE(SUM(t.amount) FILTER (WHERE t.kind = 'in'), 0)::int AS inc, COALESCE(-SUM(t.amount) FILTER (WHERE t.kind = 'out'), 0)::int AS out
       FROM generate_series(date_trunc($3, now() AT TIME ZONE $2) - 5 * ('1 ' || $3)::interval, date_trunc($3, now() AT TIME ZONE $2), ('1 ' || $3)::interval) AS g(start)
       LEFT JOIN transactions t ON t.user_id = $1 AND t.status <> 'failed' AND date_trunc($3, t.created_at AT TIME ZONE $2) = g.start
       GROUP BY g.start ORDER BY g.start`,
      [uid, TZ, period, label],
    ),
    q<{ name: string; color: number; spent: number }>(
      `SELECT c.name, c.color, COALESCE(-SUM(t.amount) FILTER (WHERE t.kind = 'out' AND ${since}), 0)::int AS spent
       FROM cards c LEFT JOIN transactions t ON t.user_id = c.user_id AND t.card_id = c.id
       WHERE c.user_id = $1 AND c.status = 'active' GROUP BY c.id, c.user_id, c.name, c.color, c.seq ORDER BY c.seq`,
      [uid, TZ, period],
    ),
  ]);
  return { ...totals, buckets, perCard };
}

export type StatementParams = { from: string; to: string; card: string; fees: boolean; notes: boolean };

/** Oldest first. `from` and `to` are Nairobi days, inclusive. With a card, `amount` is signed from its side. */
export const statementRows = (uid: string, p: StatementParams) =>
  q<Tx>(
    `SELECT s.*, COALESCE((m.card_moves->>$2)::int, s.amount) AS amount FROM (${SELECT} WHERE t.user_id = $1) s
     JOIN transactions m ON m.id = s.id
     WHERE ($2 = '' OR s.card_id = $2 OR m.card_moves ? $2)
       AND to_char(s.created_at AT TIME ZONE $3, 'YYYY-MM-DD') BETWEEN $4 AND $5
     ORDER BY s.created_at, s.id`,
    [uid, p.card, TZ, p.from, p.to],
  );

/** Today and the this-month / last-month ranges, as Nairobi days. */
export function statementPeriods() {
  const today = dayKey(new Date());
  const [y, m] = today.split("-").map(Number);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return {
    this: [`${today.slice(0, 8)}01`, today] as const,
    last: [iso(new Date(Date.UTC(y, m - 2, 1))), iso(new Date(Date.UTC(y, m - 1, 0)))] as const,
  };
}

export async function statementsData(uid: string) {
  const [cards, exports] = await Promise.all([
    listCards(uid),
    q<{ id: number; label: string; format: string; tx_count: number; saved: boolean }>("SELECT id, label, format, tx_count, params IS NOT NULL AS saved FROM statement_exports WHERE user_id = $1 ORDER BY created_at DESC, id DESC LIMIT 5", [uid]),
  ]);
  return { cards: cards.filter((c) => c.status === "active"), exports };
}
