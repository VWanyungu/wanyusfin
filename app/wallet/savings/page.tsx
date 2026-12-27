import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Screen, Svg, Glyphs } from "@/components/ui";
import { Bar } from "@/components/split";
import { Actions, Day, Header, History, ICONS, PALETTE, Tx, WalletCard } from "@/components/cards";
import { currentUid, getCard } from "@/lib/cards";

const Legend = ({ dot, label, value }: { dot: string; label: string; value: string }) => (
  <div className="flex items-center gap-2">
    <Svg name={dot} className="size-2" />
    <span className="min-w-px flex-1 text-[14px]/[18px] text-mist">{label}</span>
    <span className="text-[14px]/[18px] font-semibold">{value}</span>
  </div>
);

export default async function SavingsCard() {
  const uid = await currentUid();
  if (!uid) redirect("/login");
  const card = await getCard(uid, "savings");
  if (!card || card.status !== "active") notFound();
  return (
    <Screen className="pt-8 pb-12">
      <Header back="/wallet" title={card.name} more="/wallet/savings/archive" moreIcon="icon-archive-white" moreLabel="Archive card" />
      <div className="mt-6">
        <WalletCard grad={PALETTE[card.color]} name={card.name} icon={ICONS[card.icon]} amount={`KES ${card.balance.toLocaleString("en-KE")}`} />
      </div>
      <div className="mt-11">
        <Actions move="/wallet/move" edit="/wallet/savings/edit" />
      </div>

      <div className="mt-7 flex flex-col gap-4 rounded-[28px] bg-fg/7 p-[22px]">
        <div className="flex items-center justify-between">
          <p className="text-[16px]/[20px] font-semibold tracking-[-0.01em]">Where this money sits</p>
          <p className="text-[14px]/[18px] font-medium text-sage">KES 20,000</p>
        </div>
        <Bar
          segs={[
            [118, "#10b981"],
            [178, "#a7f3d0"],
          ]}
          h={10}
        />
        <Legend dot="dot-rent" label="In the app" value="KES 8,000" />
        <Legend dot="dot-savings-mint" label="Held outside" value="KES 12,000" />
        <div className="flex items-center gap-[14px] rounded-[20px] bg-[#00000047] py-3 pr-4 pl-[14px]">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-[22px] bg-[#a7f3d029]">
            <Svg name="icon-chart-22" className="size-[22px]" />
          </span>
          <div className="flex min-w-px flex-1 flex-col gap-[2px]">
            <p className="text-[15px]/[19px] font-semibold">Money Market Fund</p>
            <p className="text-[12px]/[15px] text-muted"><Glyphs>{"Paybill 600100 · Acc SAV-5562"}</Glyphs></p>
          </div>
        </div>
        <div className="flex gap-[10px]">
          <Link href="/wallet/savings/move-out" className="flex min-w-px flex-1 items-center justify-center gap-2 rounded-3xl bg-brand py-[14px] text-ink">
            <Svg name="icon-move-out-16" className="size-4" />
            <span className="text-[14px]/[18px] font-semibold">Move out</span>
          </Link>
          <span className="flex min-w-px flex-1 items-center justify-center gap-2 rounded-3xl bg-fg/8 py-[14px]">
            <Svg name="icon-record-16" className="size-4" />
            <span className="text-[14px]/[18px] font-semibold">Record return</span>
          </span>
        </div>
      </div>

      <div className="mt-7">
        <History>
          <Day>18 December</Day>
          <Tx kind="mmf" name="Money Market Fund" sub="Moved out via Paybill 600100" amount="KES 12,000" />
          <Day>1 December</Day>
          <Tx kind="in" name="Salary split" sub="From Unallocated" amount="+KES 10,000" />
          <Day>1 November</Day>
          <Tx kind="in" name="Salary split" sub="From Unallocated" amount="+KES 10,000" />
        </History>
      </div>
    </Screen>
  );
}
