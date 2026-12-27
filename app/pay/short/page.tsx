import Link from "next/link";
import { Bold, Screen, Spacer, Svg, Title, BottomBar } from "@/components/ui";
import { Header } from "@/components/cards";

const Option = ({ href, icon, title, sub, tag, on }: { href: string; icon: string; title: string; sub: string; tag?: string; on?: boolean }) => (
  <Link href={href} className={`flex items-center gap-[14px] rounded-3xl p-4 ${on ? "bg-[#10b98129]" : "bg-fg/7"}`}>
    <span className={`flex size-[46px] shrink-0 items-center justify-center rounded-[23px] ${on ? "bg-[#10b9814d]" : "bg-fg/10"}`}>
      <Svg name={icon} className="size-[22px]" />
    </span>
    <div className="flex min-w-px flex-1 flex-col gap-[3px]">
      <div className="flex items-center gap-2">
        <p className="text-[15px]/[19px] font-semibold whitespace-nowrap">{title}</p>
        {tag && <span className="rounded-[10px] bg-brand px-2 py-[2px] text-[10px]/[13px] font-bold whitespace-nowrap text-ink">{tag}</span>}
      </div>
      <p className={`text-[12px]/[17px] ${on ? "text-leaf" : "text-muted"}`}>{sub}</p>
    </div>
    <Svg name={on ? "p-chev-18" : "p-chev-18b"} className="size-[18px]" />
  </Link>
);

export default function InsufficientFunds() {
  return (
    <Screen className="pt-8 pb-7">
      <Header close back="/pay/paybill/amount" title="Payment" />
      <span className="mt-[22px] flex size-14 items-center justify-center rounded-[28px] bg-[#fbbf2424]">
        <Svg name="p-warning-26" className="size-[26px]" />
      </span>
      <div className="mt-4">
        <Title size={34} lh={40}>
          Food is short
          <br />
          <Bold>by KES 827</Bold>
        </Title>
      </div>
      <p className="mt-2 text-[14px]/[20px] text-muted">Paying KES 9,027 to KPLC Prepaid. Food has KES 8,200.</p>

      <div className="mt-5 flex flex-col gap-[10px]">
        <Option on href="/pay/review" icon="p-topup-22" title="Top up Food" tag="Quickest" sub="Move KES 827 from Rent, then pay" />
        <Option href="/pay/split" icon="p-split-22" title="Split across cards" sub="Pay part from Food, the rest from another card" />
      </div>

      <Spacer />
      <BottomBar>
        <Link href="/pay" className="mt-[14px] flex h-[52px] items-center justify-center rounded-[30px] bg-fg/8 text-[15px]/[19px] font-semibold">
        Cancel payment
      </Link>
      </BottomBar>
    </Screen>
  );
}
