import Link from "next/link";
import { AmountScreen } from "@/components/pay";
import { CARDS } from "@/components/split";
import { Svg, Glyphs } from "@/components/ui";

// [name, balance, gradient, note]; the first option is selected, the last is locked
const OPTIONS = [
  ["Rent", "KES 15,000", CARDS[0].grad, "Covers this payment"],
  ["Food", "KES 8,200", CARDS[1].grad, "Short by KES 827"],
  ["Savings", "KES 8,000", CARDS[3].grad, "Short by KES 1,027"],
  ["Transport", "KES 4,300", CARDS[2].grad, "Short by KES 4,727"],
  ["Emergency", "KES 6,500", CARDS[4].grad, "Locked · no spending"],
] as const;

function Option({ name, amount, grad, note, i }: { name: string; amount: string; grad: readonly [string, string]; note: string; i: number }) {
  const on = i === 0;
  const dim = on ? "" : "opacity-60";
  return (
    <div className={`flex items-center gap-3 rounded-[20px] py-[11px] pr-[14px] pl-3 ${on ? "bg-[#10b98129]" : "bg-fg/6"}`}>
      <div
        className={`relative h-8 w-12 shrink-0 overflow-hidden rounded-[7px] ${on ? "" : "opacity-45"}`}
        style={{ background: `linear-gradient(138.37deg, ${grad[0]} 14.286%, ${grad[1]} 85.714%)` }}
      >
        <span className="absolute top-3 left-[6px] h-2 w-[10px] rounded-[2px] bg-[#e8c26a]" />
      </div>
      <div className="flex min-w-px flex-1 flex-col gap-[2px]">
        <p className={`text-[15px]/[19px] font-semibold whitespace-nowrap ${dim}`}>{name}</p>
        {on ? (
          <p className="text-[12px]/[15px] whitespace-nowrap text-leaf"><Glyphs>{note}</Glyphs></p>
        ) : (
          <div className="flex items-center gap-[6px]">
            <Svg name="p-ellipse" className="size-[6px]" />
            <p className="text-[12px]/[15px] font-medium whitespace-nowrap text-gold"><Glyphs>{note}</Glyphs></p>
          </div>
        )}
      </div>
      <p className={`text-[14px]/[18px] font-semibold whitespace-nowrap ${dim}`}>{amount}</p>
      {on ? (
        <span className="flex size-[22px] shrink-0 items-center justify-center rounded-[11px] bg-brand">
          <Svg name="p-check-13" className="size-[13px]" />
        </span>
      ) : i === 4 ? (
        <span className="flex size-[22px] shrink-0 items-center justify-center">
          <Svg name="p-lock-18" className="size-[18px]" />
        </span>
      ) : (
        <span className="size-[22px] shrink-0 rounded-[11px] border-[1.5px] border-solid border-fg/30" />
      )}
    </div>
  );
}

export default function SourcePicker() {
  return (
    <AmountScreen
      back="/pay/paybill/amount"
      title="Pay Bill"
      chip={{ c: "K", name: "KPLC Prepaid", sub: "Paybill 888880 · Acc 1234567", change: "/pay/paybill" }}
      value="9,000"
      fee="Paybill fee KES 27"
      total="Total KES 9,027"
      next="/pay/review"
      source={{ icon: "p-food-20", name: "Rent", sub: "KES 15,000 available" }}
    >
      <div className="fixed inset-0 z-20 bg-[#00000099]" />
      <div className="fixed inset-x-0 bottom-0 z-20 mx-auto flex max-h-[85dvh] w-full max-w-[390px] overflow-y-auto flex-col rounded-t-[32px] bg-surface px-5 pt-[10px] pb-[calc(1.75rem+env(safe-area-inset-bottom))]">
        <div className="flex justify-center">
          <span className="h-1 w-10 rounded-[2px] bg-fg/25" />
        </div>
        <div className="mt-[14px] flex items-center justify-between">
          <div className="flex flex-col gap-[2px] whitespace-nowrap">
            <p className="text-[20px]/[25px] font-bold tracking-[-0.02em]">Pay from</p>
            <p className="text-[12px]/[15px] text-muted">KES 9,000 + KES 27 fee = KES 9,027</p>
          </div>
          <Link href="/pay/paybill/amount" aria-label="Close" className="flex size-9 items-center justify-center rounded-[18px] bg-fg/8">
            <Svg name="p-close-18" className="size-[18px]" />
          </Link>
        </div>
        <div className="mt-[14px] flex flex-col gap-2">
          {OPTIONS.map(([name, amount, grad, note], i) => (
            <Option key={name} name={name} amount={amount} grad={grad} note={note} i={i} />
          ))}
        </div>
        <Link href="/pay/split" className="mt-[14px] flex items-center justify-center gap-2 rounded-[22px] bg-fg/8 py-[15px] text-[13px]/[16px] font-semibold whitespace-nowrap">
          <Svg name="p-split-18" className="size-[18px]" />
          Not enough in one card? Split across cards
        </Link>
      </div>
    </AmountScreen>
  );
}
