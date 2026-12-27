import { Bold, CtaButton, Screen, Spacer, Svg, Title, Glyphs, BottomBar } from "@/components/ui";
import { Header } from "@/components/cards";
import { Thumb } from "@/components/pay";
import { CARDS } from "@/components/split";

const ROWS = [
  [CARDS[1].grad, "Food", "KES 8,200 available · all", "8,200"],
  [CARDS[0].grad, "Rent", "KES 15,000 available", "827"],
] as const;

export default function SplitPayment() {
  return (
    <Screen className="pt-8 pb-7">
      <Header back="/pay/source" title="Split payment" />
      <div className="mt-[18px]">
        <Title size={34} lh={40}>
          Cover
          <br />
          <Bold>KES 9,027</Bold>
        </Title>
      </div>

      <div className="mt-[14px] flex flex-col gap-2">
        <div className="relative h-[10px] overflow-hidden rounded-[5px] bg-fg/10">
          <span className="absolute top-0 left-0 h-[10px] w-[309px] bg-[#14b8a6]" />
          <span className="absolute top-0 left-[309px] h-[10px] w-[33px] bg-[#10b981]" />
        </div>
        <div className="flex items-center justify-between">
          <p className="text-[12px]/[15px] font-medium whitespace-nowrap text-mist">KES 9,027 of 9,027</p>
          <span className="flex items-center gap-[5px] rounded-xl bg-[#10b9812e] py-1 pr-[10px] pl-[9px]">
            <Svg name="p-check-12g" className="size-3" />
            <span className="text-[11px]/[14px] font-semibold whitespace-nowrap text-mint">Fully covered</span>
          </span>
        </div>
      </div>

      <p className="mt-4 text-[12px]/[15px] font-semibold whitespace-nowrap text-muted">Pay from</p>
      <div className="mt-2 flex flex-col gap-2">
        {ROWS.map(([grad, name, sub, amount]) => (
          <div key={name} className="flex items-center gap-3 rounded-[20px] bg-fg/7 p-3">
            <Thumb grad={grad} />
            <div className="flex min-w-px flex-1 flex-col gap-[2px] whitespace-nowrap">
              <p className="text-[15px]/[19px] font-semibold">{name}</p>
              <p className="text-[12px]/[15px] text-muted"><Glyphs>{sub}</Glyphs></p>
            </div>
            <span className="flex items-center gap-1 rounded-2xl bg-fg/10 px-3 py-2 whitespace-nowrap">
              <span className="text-[11px]/[14px] font-medium text-sage">KES</span>
              <span className="text-[15px]/[19px] font-bold">{amount}</span>
            </span>
          </div>
        ))}
        <div className="flex items-center justify-center gap-2 rounded-[20px] border border-dashed border-fg/18 py-[14px]">
          <Svg name="p-plus-16" className="size-4" />
          <span className="text-[13px]/[16px] font-semibold whitespace-nowrap text-mint">Add another card</span>
        </div>
      </div>

      <p className="mt-[10px] text-[12px]/[17px] text-muted">Charged as one M-Pesa payment. Each card is debited separately.</p>
      <Spacer />
      <BottomBar><CtaButton href="/pay/review">Review</CtaButton></BottomBar>
    </Screen>
  );
}
