import Link from "next/link";
import { redirect } from "next/navigation";
import { ActivityFilters } from "@/components/activity-filters";
import { Cap } from "@/components/pay";
import { MenuButton, Screen, Svg, Money, Glyphs } from "@/components/ui";
import { activityDays, activityMonths, holder, kes, sign, time, type Kind } from "@/lib/activity";
import { currentUid, listCards } from "@/lib/cards";

const ICON: Record<Kind, string> = { out: "a-tx-out", in: "a-tx-in", split: "a-tx-split", between: "a-tx-between" };

const TYPES: [Kind, string][] = [["out", "Money out"], ["in", "Money in"], ["split", "Splits"], ["between", "Between cards"]];

/** 05a Transactions. Search and filters come from ?q=&card=&type=&month=. */
export default async function Activity({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const uid = await currentUid();
  if (!uid) redirect("/login");
  const params = await searchParams;
  const one = (k: string) => {
    const v = params[k];
    return typeof v === "string" ? v.trim() : "";
  };
  const filter = { q: one("q"), card: one("card"), type: one("type"), month: one("month") };
  const [days, months, cards] = await Promise.all([activityDays(uid, filter), activityMonths(uid), listCards(uid)]);
  const filtered = Object.values(filter).some(Boolean);

  return (
    <Screen>
      <MenuButton />
      <ActivityFilters
        key={JSON.stringify(filter)}
        q={filter.q}
        filters={[
          { name: "card", all: "Cards", value: filter.card, options: cards.map((c): [string, string] => [c.id, c.name]) },
          { name: "type", all: "Type", value: filter.type, options: TYPES },
          { name: "month", all: "Month", value: filter.month, options: months },
        ]}
      />

      {!days.length && <p className="mt-6 text-[14px]/[18px] text-muted">{filtered ? "Nothing matches." : "No activity yet."}</p>}
      {days.map(({ label, rows }, i) => (
        <div key={label} className={`flex w-full flex-col ${i ? "mt-3" : "mt-4"}`}>
          <Cap>{label}</Cap>
          <div className="mt-1 flex flex-col">
            {rows.map((t) => (
              <Link key={t.id} href={`/activity/detail?id=${t.id}`} className="flex w-full items-center gap-3 py-2">
                <span className={`flex size-11 shrink-0 items-center justify-center rounded-[22px] ${t.kind === "in" || t.kind === "split" ? "bg-[#10b9812e]" : "bg-fg/8"}`}>
                  <Svg name={ICON[t.kind]} className="size-[20.24px]" />
                </span>
                <div className="flex min-w-px flex-1 flex-col gap-[2px] whitespace-nowrap">
                  <p className="text-[15px]/[19px] font-semibold"><Glyphs>{t.title}</Glyphs></p>
                  <p className="text-[12px]/[15px] text-muted"><Glyphs>{[t.method, holder(t), time(t.created_at)].filter(Boolean).join(" · ")}</Glyphs></p>
                </div>
                <div className="flex flex-col items-end gap-[3px]">
                  <p className={`text-[15px]/[19px] font-bold whitespace-nowrap ${t.kind === "in" ? "text-mint" : ""}`}><Money>{sign(t.kind, "−") + kes(Math.abs(t.amount))}</Money></p>
                  {t.status === "failed" && <span className="rounded-lg bg-[#f871712e] px-[7px] py-[2px] text-[10px]/[13px] font-semibold text-danger">Failed</span>}
                  {t.status === "pending" && <span className="rounded-lg bg-[#fbbf2429] px-[7px] py-[2px] text-[10px]/[13px] font-semibold text-gold">Pending</span>}
                </div>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </Screen>
  );
}
