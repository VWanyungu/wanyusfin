import { q } from "./db";
import { listCards } from "./cards";
import { TZ, dayLabel, holder, kes, recentTransactions, sign } from "./activity";

/** Everything the Home screen shows for one user. */
export async function homeData(uid: string) {
  const [cards, [u], rows] = await Promise.all([
    listCards(uid),
    q<{ unallocated: number; name: string | null }>("SELECT unallocated, name FROM users WHERE id = $1", [uid]),
    recentTransactions(uid, 15),
  ]);
  const active = cards.filter((c) => c.status === "active");
  const hour = Number(new Date().toLocaleTimeString("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: TZ }).slice(0, 2));
  return {
    greeting: hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening",
    name: u?.name?.split(" ")[0] ?? "", // no name until ID details are saved
    total: active.reduce((sum, c) => sum + c.balance, 0) + (u?.unallocated ?? 0), // cards plus the Unallocated pool
    cards: active,
    transactions: rows.map((t) => ({
      id: t.id,
      title: t.title,
      sub: [t.status === "failed" && "Failed", holder(t) ?? t.method, dayLabel(t.created_at)].filter(Boolean).join(" · "),
      amount: `${sign(t.kind)}KES ${kes(Math.abs(t.amount))}`,
      income: t.kind === "in",
    })),
    kes,
  };
}
