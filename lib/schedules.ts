import { randomUUID } from "node:crypto";
import { sendMoney } from "./cards";
import { q } from "./db";
import { why } from "./mpesa";
import { dispatch } from "./payout";
import { byPhone, parsePayee, refuseSend, type Payee } from "./phone";
import { isDate, isShortage, nextDate, REPEATS, today, type Rule } from "./schedule-date";

export type Schedule = Payee & Rule & { id: number; amount: number; cardId: string | null; nextDate: string | null; fallback: boolean; remind: boolean; paused: boolean; note: string | null };

const COLS = `id, mode, number, account, name, amount, card_id AS "cardId", repeat, every, day, ends::text AS ends, next_date::text AS "nextDate", fallback, remind, paused, note`;

/** Soonest first; finished one-offs last. */
export const listSchedules = (uid: string) => q<Schedule>(`SELECT ${COLS} FROM schedules WHERE user_id = $1 ORDER BY next_date NULLS LAST, id`, [uid]);

export const getSchedule = async (uid: string, id: number) =>
  Number.isSafeInteger(id) ? (await q<Schedule>(`SELECT ${COLS} FROM schedules WHERE user_id = $1 AND id = $2`, [uid, id]))[0] : undefined;

/** Validate untrusted JSON into the column values, or say why not. */
export async function parseSchedule(uid: string, b: Record<string, unknown>) {
  const payee = parsePayee(b.mode, b.number, b.account, b.name);
  if (typeof payee === "string") return payee;
  const amount = b.amount as number;
  if (!Number.isInteger(amount) || amount < 1 || amount > 250_000) return "Enter an amount from 1 to 250,000";
  if (byPhone(payee.mode) && amount < 10) return "M-Pesa sends KES 10 or more";
  const repeat = REPEATS.find((r) => r === b.repeat);
  if (!repeat) return "Pick how often to pay";
  if (!isDate(b.date) || b.date < today()) return "Pick a date from today onwards";
  const every = repeat === "once" ? 1 : (b.every as number);
  if (!Number.isInteger(every) || every < 1 || every > 365) return "Repeat every 1 to 365";
  const ends = repeat === "once" || !b.ends ? null : b.ends;
  if (ends !== null && (!isDate(ends) || ends < b.date)) return "The end date can’t be before the first payment";
  let cardId: string | null = null;
  if (b.from !== "unallocated") {
    const [card] = await q<{ id: string; name: string; lockOn: boolean; mode: number; payees: string[] }>(`SELECT id, name, lock_on AS "lockOn", mode, payees FROM cards WHERE user_id = $1 AND id = $2 AND status = 'active'`, [uid, String(b.from)]);
    if (!card) return "Pick where to pay from";
    // Lock and payee rules only; the balance is checked on the day.
    const refused = refuseSend({ ...card, balance: Infinity, min: null }, amount, payee);
    if (refused) return refused;
    cardId = card.id;
  }
  return [payee.mode, payee.number, payee.account, payee.name, amount, cardId, repeat, Number(b.date.slice(8)), b.date, cardId !== null && b.fallback === true, every, ends, b.remind === true];
}

/** Make one payment. Returns what to show under the schedule. */
async function pay(s: Schedule & { uid: string }) {
  const payee: Payee = { mode: s.mode, number: s.number, account: s.account, name: s.name };
  let paid = await sendMoney(s.uid, s.cardId ?? "unallocated", payee, s.amount);
  if (typeof paid === "string" && s.fallback && isShortage(paid)) paid = await sendMoney(s.uid, "unallocated", payee, s.amount);
  if (typeof paid === "string") return `Skipped ${today()}: ${paid}`;
  const refused = await dispatch(paid.id, payee, s.amount, randomUUID());
  return refused ? `Failed ${today()}: ${refused} Money returned.` : `Sent to M-Pesa ${today()}`;
}

/**
 * Pay everything due. Each row is moved to its next date before paying, so two runners can never pay it twice.
 * shortcut: a crash between the two skips that one payment (visible as no note); add a run log if that matters.
 */
export async function runDue() {
  const now = today();
  const due = await q<Rule & { id: number; nextDate: string }>(
    `SELECT id, repeat, every, day, ends::text AS ends, next_date::text AS "nextDate" FROM schedules WHERE NOT paused AND next_date <= $1 ORDER BY next_date, id LIMIT 100`,
    [now],
  );
  let ran = 0;
  for (const d of due) {
    let next = nextDate(d.nextDate, d);
    while (next && next <= now) next = nextDate(next, d); // missed periods are paid once, not each
    const [s] = await q<Schedule & { uid: string }>(
      `UPDATE schedules SET next_date = $3, note = NULL WHERE id = $1 AND next_date = $2 AND NOT paused RETURNING user_id AS uid, ${COLS}`,
      [d.id, d.nextDate, next],
    );
    if (!s) continue; // another runner took it, or it was just paused or edited
    try {
      await q("UPDATE schedules SET note = $2 WHERE id = $1", [s.id, await pay(s)]);
      ran++;
    } catch (e) {
      console.error(`Schedule ${s.id} failed:`, e);
      await q("UPDATE schedules SET note = $2 WHERE id = $1", [s.id, `Problem on ${now}: ${why(e)}. Check Activity before paying by hand.`]);
    }
  }
  return ran;
}
