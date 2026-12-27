import Link from "next/link";
import { redirect } from "next/navigation";
import { Header } from "@/components/cards";
import { Seg } from "@/components/pay";
import { Screen, Svg } from "@/components/ui";
import { currentUid, listCards } from "@/lib/cards";
import { payeeDetail } from "@/lib/phone";
import { repeatLabel, shortDate } from "@/lib/schedule-date";
import { listSchedules } from "@/lib/schedules";

const kes = (n: number) => n.toLocaleString("en-KE");

/** 04q Scheduled payments */
export default async function ScheduledPayments({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const uid = await currentUid();
  if (!uid) redirect("/login");
  const [all, cards, { tab }] = await Promise.all([listSchedules(uid), listCards(uid), searchParams]);
  const active = all.filter((s) => !s.paused && s.nextDate);
  const idle = all.filter((s) => s.paused || !s.nextDate);
  const shown = tab === "paused" ? idle : active;
  const next = active[0];
  const card = (id: string | null) => cards.find((c) => c.id === id && c.status === "active");
  const sourceName = (id: string | null) => (id ? (card(id)?.name ?? "Archived card") : "Unallocated");

  return (
    <Screen>
      <Header back="/pay" title="Scheduled" more="/pay/scheduled/new" moreIcon="p-add-22" />
      {next && (
        <div className="on-color relative mt-[14px] flex w-full flex-col gap-[10px] overflow-hidden rounded-[28px] px-5 py-[18px]" style={{ background: "linear-gradient(153.3deg, rgb(16,185,129) 14.286%, rgb(6,95,70) 85.714%)" }}>
          <Svg name="p-ellipse-220" className="absolute top-[-120px] left-[190px] size-[220px]" />
          <p className="relative text-[11px]/[14px] font-semibold text-fg/75">Next up · {shortDate(next.nextDate!)}</p>
          <div className="relative flex items-end gap-2">
            <span className="text-[16px]/[20px] font-medium text-[#e7fff4cc]">KES</span>
            <span className="text-[34px]/[43px] font-bold tracking-[-0.03em]">{kes(next.amount)}</span>
          </div>
          <p className="relative text-[13px]/[16px] text-[#e7fff4e6]">
            {next.name || payeeDetail(next)} · from {sourceName(next.cardId)} · {repeatLabel(next).toLowerCase()}
          </p>
        </div>
      )}
      <Seg className="mt-[14px]" items={[`Active · ${active.length}`, `Paused & done · ${idle.length}`]} on={tab === "paused" ? 1 : 0} hrefs={["/pay/scheduled", "/pay/scheduled?tab=paused"]} />

      {shown.length === 0 && <p className="mt-6 text-center text-[14px]/[20px] text-muted">{tab === "paused" ? "Nothing paused or finished." : "No automatic payments yet."}</p>}
      {shown.map((s) => {
        const title = s.name || payeeDetail(s);
        const balance = card(s.cardId)?.balance;
        return (
          <div key={s.id} className="mt-[10px] flex w-full flex-col gap-[10px] rounded-[24px] bg-fg/7 px-[14px] py-[13px]">
            <Link href={`/pay/scheduled/edit?id=${s.id}`} className="flex w-full items-center gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-[22px] bg-[#10b98133] text-[17px]/[21px] font-semibold text-pale">{title[0].toUpperCase()}</span>
              <div className="flex min-w-px flex-1 flex-col gap-[2px]">
                <p className="truncate text-[15px]/[19px] font-semibold">{title}</p>
                <p className="text-[12px]/[15px] text-muted">
                  {repeatLabel(s)} · {sourceName(s.cardId)}
                  {s.ends && ` · until ${shortDate(s.ends)}`}
                </p>
              </div>
              <div className="flex flex-col items-end gap-[3px] whitespace-nowrap">
                <p className="text-[14px]/[18px] font-bold">{kes(s.amount)}</p>
                <p className="text-[11px]/[14px] font-medium text-mint">{!s.nextDate ? "Done" : s.paused ? "Paused" : shortDate(s.nextDate)}</p>
              </div>
            </Link>
            {s.note && <p className="text-[12px]/[15px] text-muted">{s.note}</p>}
            {!s.paused && s.nextDate && balance !== undefined && balance < s.amount && (
              <Link href="/add-money" className="flex w-full items-center gap-2 rounded-[14px] bg-[#fbbf241a] px-[10px] py-[7px]">
                <Svg name="p-ellipse-7" className="size-[7px]" />
                <span className="flex-1 text-[12px]/[15px] font-medium text-gold">
                  {sourceName(s.cardId)} has {kes(balance)} · short by {kes(s.amount - balance)}
                </span>
                <span className="text-[12px]/[15px] font-semibold text-mint">Top up</span>
              </Link>
            )}
          </div>
        );
      })}
    </Screen>
  );
}
