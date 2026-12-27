// Calendar maths on "YYYY-MM-DD" strings. Pure, so lib/schedule.test.mjs can load it with plain Node.
export const REPEATS = ["once", "daily", "weekly", "monthly"] as const;
export type Repeat = (typeof REPEATS)[number];
/** How a schedule recurs. `day` is the chosen day of month, `ends` the last day it may pay. */
export type Rule = { repeat: Repeat; every: number; day: number; ends: string | null };

/** Today in Nairobi (UTC+3, no daylight saving). */
export const today = (now = Date.now()) => new Date(now + 3 * 3_600_000).toISOString().slice(0, 10);

export const tomorrow = () => today(Date.now() + 86_400_000);

export const isDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(`${s}T00:00:00Z`).toJSON()?.slice(0, 10) === s;

/** The run after `date`, clamping `day` to short months. null for a one-off, or past the end date. */
export function nextDate(date: string, { repeat, every, day, ends }: Rule): string | null {
  if (repeat === "once") return null;
  const d = new Date(`${date}T00:00:00Z`);
  if (repeat !== "monthly") d.setUTCDate(d.getUTCDate() + every * (repeat === "weekly" ? 7 : 1));
  else {
    d.setUTCMonth(d.getUTCMonth() + every, 1);
    const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    d.setUTCDate(Math.min(day, last));
  }
  const next = d.toISOString().slice(0, 10);
  return ends && next > ends ? null : next;
}

/** The first run on or after `from`, so missed periods are not all paid at once. null = it has ended. */
export function rollForward(date: string, rule: Rule, from: string) {
  if (rule.repeat === "once") return date < from ? from : date;
  let next: string | null = date;
  while (next && next < from) next = nextDate(next, rule);
  return next;
}

/** "Monthly", "Every 2 weeks" */
export function repeatLabel({ repeat, every }: { repeat: Repeat; every: number }) {
  if (repeat === "once") return "Once";
  if (every === 1) return { daily: "Daily", weekly: "Weekly", monthly: "Monthly" }[repeat];
  return `Every ${every} ${{ daily: "days", weekly: "weeks", monthly: "months" }[repeat]}`;
}

/** Only a shortage may fall back to Unallocated; a locked card or unlisted payee must not be bypassed. */
export const isShortage = (refusal: string) => /^Not enough money|must keep KES/.test(refusal);

/** "2027-01-05" -> "5 Jan" */
export const shortDate = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-KE", { day: "numeric", month: "short", timeZone: "UTC" });
