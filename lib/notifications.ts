import { listCards } from "./cards";
import { q } from "./db";
import { payeeDetail } from "./phone";
import { today, tomorrow } from "./schedule-date";
import { listSchedules } from "./schedules";

export type Notification = { id: string; icon: "money" | "split" | "failed" | "bill"; title: string; body: string; warn?: string; href: string };

const kes = (n: number) => n.toLocaleString("en-KE");

/** The kinds of alert the user switched off. */
export const mutedAlerts = async (uid: string) => (await q<{ notify_off: string[] }>("SELECT notify_off FROM users WHERE id = $1", [uid]))[0]?.notify_off ?? [];

/** Everything to tell the user: bills due by tomorrow, then the last week's deposits, splits and failed payments. */
export async function listNotifications(uid: string): Promise<Notification[]> {
  const off = await mutedAlerts(uid);
  const [schedules, cards, txs] = await Promise.all([
    listSchedules(uid),
    listCards(uid),
    q<{ id: string; title: string; kind: "in" | "split" | "out"; amount: number; problem: string | null }>(
      `SELECT id, title, kind, amount, problem FROM transactions WHERE user_id = $1 AND ((kind = 'in' AND $2) OR (kind = 'split' AND $3) OR status = 'failed')
       AND created_at > now() - interval '7 days' ORDER BY created_at DESC, id DESC LIMIT 20`,
      [uid, !off.includes("money"), !off.includes("split")],
    ),
  ]);
  const now = today();
  const soon = tomorrow();

  const bills = schedules
    .filter((s) => !off.includes("bill") && s.remind && !s.paused && s.nextDate && s.nextDate <= soon)
    .map((s): Notification => {
      const card = cards.find((c) => c.id === s.cardId);
      const short = card ? s.amount - card.balance : 0;
      return {
        id: `bill-${s.id}-${s.nextDate}`,
        icon: "bill",
        title: `Payment due ${s.nextDate! <= now ? "today" : "tomorrow"}`,
        body: `${s.name || payeeDetail(s)} · KES ${kes(s.amount)} from ${card?.name ?? "Unallocated"}.`,
        warn: short > 0 ? `${card!.name} is short by KES ${kes(short)}.` : undefined,
        href: `/pay/scheduled/edit?id=${s.id}`,
      };
    });

  const moves = txs.map((t): Notification => {
    const href = `/activity/detail?id=${t.id}`;
    if (t.kind === "in") return { id: `in-${t.id}`, icon: "money", title: "Money received", body: `KES ${kes(t.amount)} · ${t.title}`, href };
    if (t.kind === "split") return { id: `split-${t.id}`, icon: "split", title: "Split completed", body: `KES ${kes(t.amount)} · ${t.title}`, href };
    return { id: `failed-${t.id}`, icon: "failed", title: "Payment failed", body: `KES ${kes(-t.amount)} to ${t.title}. ${t.problem ?? ""} Money returned.`, href };
  });

  return [...bills, ...moves];
}
