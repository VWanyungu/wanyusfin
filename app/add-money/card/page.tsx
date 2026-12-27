import { Header } from "@/components/cards";
import { Pill } from "@/components/form";
import { Cap, Seg, Thumb } from "@/components/pay";
import { CARDS } from "@/components/split";
import { CtaButton, Screen, Spacer, Svg, BottomBar } from "@/components/ui";

const OPTIONS: [number, string][] = [
  [0, ""],
  [1, "KES 8,200"],
  [2, "KES 4,300"],
  [3, "KES 8,000 in app"],
];

/** 06c Top up a card */
export default function TopUpCard() {
  return (
    <Screen>
      <Header back="/wallet" title="Top up a card" />
      <Cap className="mt-4">Choose a card</Cap>
      <div className="mt-2 flex w-full flex-col gap-2">
        {OPTIONS.map(([i, sub], n) => {
          const c = CARDS[i];
          return (
            <div key={c.name} className={`flex w-full items-center gap-3 rounded-[20px] py-[10px] pr-[14px] pl-3 ${n ? "bg-fg/6" : "bg-[#10b98129]"}`}>
              <Thumb grad={c.grad} />
              <div className="flex min-w-px flex-1 flex-col gap-[2px] whitespace-nowrap">
                <p className="text-[15px]/[19px] font-semibold">{c.name}</p>
                {n ? (
                  <p className="text-[11px]/[14px] text-muted">{sub}</p>
                ) : (
                  <p className="text-[11px]/[14px] text-muted">KES 5,973</p>
                )}
              </div>
              {n ? (
                <span className="size-[22px] shrink-0 rounded-[11px] border-[1.5px] border-solid border-fg/30" />
              ) : (
                <span className="flex size-[22px] shrink-0 items-center justify-center rounded-[11px] bg-brand">
                  <Svg name="m-check-13" className="size-[13px]" />
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-[18px] flex w-full justify-center">
        <div className="flex items-end gap-2 whitespace-nowrap">
          <span className="text-[20px]/[25px] font-medium text-sage">KES</span>
          <span className="text-[44px]/[50px] font-bold tracking-[-0.04em]">1,000</span>
        </div>
      </div>
      <div className="mt-2 flex w-full justify-center gap-2">
        {["500", "1,000", "5,000", "10,000"].map((t, i) => (
          <Pill key={t} on={i === 1} px="px-[14px]">
            {t}
          </Pill>
        ))}
      </div>

      <Cap className="mt-4">Pay with</Cap>
      <Seg className="mt-2" items={["M-Pesa STK", "Unallocated"]} />

      <Spacer />
      <BottomBar>
        <CtaButton href="/wallet">Top up Rent</CtaButton>
      </BottomBar>
    </Screen>
  );
}
