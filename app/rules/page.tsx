import Link from "next/link";
import { redirect } from "next/navigation";
import { PALETTE } from "@/components/cards";
import { RuleToggle } from "@/components/rule-toggle";
import { Body, Bold, MenuButton, Screen, Svg, Title } from "@/components/ui";
import { currentUid, listCards } from "@/lib/cards";
import { listRules } from "@/lib/split-rules";

export default async function SplitRules() {
  const uid = await currentUid();
  if (!uid) redirect("/login");
  const [rules, all] = await Promise.all([listRules(uid), listCards(uid)]);
  const cards = all.filter((c) => c.status === "active");
  return (
    <Screen className="pt-8 pb-10">
      <MenuButton />
      <div className="mt-5 flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-[14px]/[18px] text-muted">Your money, on autopilot</p>
          <Title size={36} lh={42}>
            Auto-<Bold>split</Bold>
          </Title>
        </div>
        <Link href="/rules/edit" aria-label="New rule" className="flex size-12 items-center justify-center rounded-3xl bg-brand">
          <Svg name="icon-plus-22" className="size-[22px]" />
        </Link>
      </div>

      <div className="mt-6 flex flex-col gap-3">
        {rules.map((r) => {
          const parts = cards.flatMap((c) => (r.shares[c.id] > 0 ? [{ ...c, pct: r.shares[c.id] }] : []));
          return (
            <div key={r.id} className="flex flex-col gap-3 rounded-[24px] bg-fg/7 p-4">
              <div className="flex items-center gap-3">
                <div className="flex min-w-px flex-1 flex-col gap-[2px]">
                  <p className={`truncate text-[18px]/[23px] font-semibold ${r.paused ? "text-sage" : "text-fg"}`}>{r.name}</p>
                  <p className="text-[12px]/[15px] text-muted">{r.paused ? "Paused" : "Active"}</p>
                </div>
                <Link href={`/rules/edit?id=${r.id}`} aria-label={`Edit ${r.name} rule`} className="text-[14px]/[18px] font-semibold text-mint">
                  Edit
                </Link>
                <RuleToggle id={r.id} name={r.name} paused={r.paused} />
              </div>
              <div className={`flex h-2 gap-[2px] overflow-hidden rounded-full bg-fg/8 ${r.paused ? "opacity-40" : ""}`}>
                {parts.map((p) => (
                  <div key={p.id} style={{ width: `${p.pct}%`, background: PALETTE[p.color][0] }} />
                ))}
              </div>
              <div className="flex flex-wrap gap-[6px]">
                {parts.map((p) => (
                  <span key={p.id} className="flex items-center gap-[6px] rounded-xl bg-fg/10 px-[10px] py-1 text-[12px]/[15px] font-semibold text-mist">
                    <span className="size-2 rounded-full" style={{ background: PALETTE[p.color][0] }} />
                    {p.name} {p.pct}%
                  </span>
                ))}
                {!parts.length && <span className="text-[12px]/[15px] text-muted">No cards yet</span>}
              </div>
            </div>
          );
        })}
        {!rules.length && <Body>No split rules yet. Add one with the + button.</Body>}
        <Link href="/history" className="flex justify-center py-2 text-[14px]/[18px] font-semibold text-mint">
          Split history
        </Link>
        <div className="flex items-center gap-3 rounded-[20px] bg-fg/4 px-4 py-[14px]">
          <Svg name="icon-wallet" className="size-5" />
          <div className="flex min-w-px flex-1 flex-col gap-[2px]">
            <p className="text-[14px]/[18px] font-semibold text-mist">No rule matches</p>
            <p className="text-[12px]/[15px] text-muted">Money waits in Unallocated until you decide</p>
          </div>
        </div>
      </div>
    </Screen>
  );
}
