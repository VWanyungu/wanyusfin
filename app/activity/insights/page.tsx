import { redirect } from "next/navigation";
import { Header } from "@/components/cards";
import { Cap, Seg } from "@/components/pay";
import { CARDS } from "@/components/split";
import { Screen, Svg } from "@/components/ui";
import { PERIODS, insights, kes } from "@/lib/activity";
import { currentUid } from "@/lib/cards";

const Stat = ({ icon, label, value }: { icon: string; label: string; value: string }) => (
  <div className="flex min-w-px flex-1 flex-col gap-1 rounded-[24px] bg-fg/7 px-4 py-[14px]">
    <div className="flex items-center gap-[6px]">
      <Svg name={icon} className="size-[14px]" />
      <p className="text-[12px]/[15px] font-medium text-muted">{label}</p>
    </div>
    <div className="flex items-end gap-1 whitespace-nowrap">
      <span className="text-[12px]/[15px] font-medium text-sage">KES</span>
      <span className="text-[22px]/[28px] font-bold tracking-[-0.02em]">{value}</span>
    </div>
  </div>
);

const Track = ({ pct, color }: { pct: number; color: string }) => (
  <div className="h-[6px] w-full overflow-hidden rounded-[3px] bg-fg/8">
    <div className="h-[6px] rounded-[3px]" style={{ width: `${pct}%`, background: color }} />
  </div>
);

/** 05c Insights. The period comes from ?period=week|month|year. */
export default async function Insights({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  const uid = await currentUid();
  if (!uid) redirect("/login");
  const asked = (await searchParams).period;
  const period = PERIODS.find((p) => p === asked) ?? "month";
  const d = await insights(uid, period);

  // Bars are scaled to the biggest week, month, year or card so the chart always fills its space (98px tall max).
  const peak = Math.max(1, ...d.buckets.flatMap((m) => [m.inc, m.out]));
  const bar = (v: number) => (v ? Math.max(4, Math.round((98 * v) / peak)) : 0);
  const top = Math.max(1, ...d.perCard.map((c) => c.spent));

  return (
    <Screen className="pt-8 pb-7">
      <Header back="/activity" title="Insights" />
      <Seg className="mt-[14px]" items={["Week", "Month", "Year"]} on={PERIODS.indexOf(period)} hrefs={PERIODS.map((p) => `/activity/insights?period=${p}`)} />
      <div className="mt-[14px] flex w-full gap-[10px]">
        <Stat icon="a-income-14" label={`Income this ${period}`} value={kes(d.income)} />
        <Stat icon="a-spend-14" label={`Spent this ${period}`} value={kes(d.spending)} />
      </div>

      <div className="mt-3 flex w-full flex-col gap-3 rounded-[28px] bg-fg/7 px-[18px] pt-4 pb-[14px]">
        <div className="flex items-center justify-between">
          <p className="text-[14px]/[18px] font-semibold">{`${period[0].toUpperCase()}${period.slice(1)} by ${period}`}</p>
          <div className="flex gap-[10px] text-[11px]/[14px] font-medium text-muted">
            <span className="flex items-center gap-1">
              <Svg name="a-dot-1" className="size-2" />
              In
            </span>
            <span className="flex items-center gap-1">
              <Svg name="a-dot-2" className="size-2" />
              Out
            </span>
          </div>
        </div>
        <div className="flex items-end justify-between">
          {d.buckets.map((m, i) => {
            const now = i === d.buckets.length - 1; // the current one is last
            return (
              <div key={m.m} className="flex flex-col items-center gap-[6px]">
                <div className="flex items-end gap-1">
                  <span className="w-[14px] rounded-[5px] bg-[#10b981]" style={{ height: bar(m.inc) }} />
                  <span className={`w-[14px] rounded-[5px] ${now ? "bg-[#9fb7ab]" : "bg-[#9fb7ab8c]"}`} style={{ height: bar(m.out) }} />
                </div>
                <span className={`text-[11px]/[14px] ${now ? "font-semibold" : "text-muted"}`}>{m.m}</span>
              </div>
            );
          })}
        </div>
      </div>

      <Cap className="mt-4">Breakdown</Cap>
      <table className="mt-2 w-full overflow-hidden rounded-[28px] bg-fg/7 text-right text-[13px]/[16px] tabular-nums [&_td]:py-[9px] [&_th]:py-[9px] [&_tr>*:first-child]:pl-[18px] [&_tr>*:first-child]:text-left [&_tr>*:last-child]:pr-[18px]">
        <thead className="text-[11px]/[14px] text-muted">
          <tr>
            <th scope="col" className="font-medium">{period === "week" ? "Week of" : period === "month" ? "Month" : "Year"}</th>
            <th scope="col" className="font-medium">In</th>
            <th scope="col" className="font-medium">Out</th>
          </tr>
        </thead>
        <tbody>
          {d.buckets.toReversed().map((m) => (
            <tr key={m.m} className="border-t border-fg/8">
              <th scope="row" className="font-semibold">{m.m}</th>
              <td className="text-mint">{kes(m.inc)}</td>
              <td>{kes(m.out)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <Cap className="mt-4">{`Spending per card this ${period}`}</Cap>
      <div className="mt-2 flex w-full flex-col gap-[14px] rounded-[28px] bg-fg/7 px-[18px] py-4">
        {!d.perCard.length && <p className="text-[13px]/[16px] text-muted">No cards yet.</p>}
        {d.perCard.map((c) => {
          const color = CARDS[c.color]?.bar ?? "#84cc16"; // the sixth card colour is lime
          return (
            <div key={c.name} className="flex flex-col gap-[6px]">
              <div className="flex items-center justify-between text-[13px]/[16px] font-semibold">
                <span className="flex items-center gap-2">
                  <span className="size-2 rounded-full" style={{ background: color }} />
                  {c.name}
                </span>
                <span className="text-mist">KES {kes(c.spent)}</span>
              </div>
              <Track pct={(100 * c.spent) / top} color={color} />
            </div>
          );
        })}
      </div>

    </Screen>
  );
}
