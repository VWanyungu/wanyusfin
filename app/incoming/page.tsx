import Link from "next/link";
import { CtaButton, Screen, Svg, Glyphs, BottomBar } from "@/components/ui";
import { Bar, CARDS, FADE_XL, Toggle, glowXl, splitSegs } from "@/components/split";

const AMOUNTS = ["KES 20,000", "KES 10,000", "KES 5,000", "KES 10,000", "KES 5,000"];

const Secondary = ({ href, icon, children }: { href: string; icon: string; children: string }) => (
  <Link href={href} className="flex min-w-px flex-1 items-center justify-center gap-2 rounded-[28px] bg-fg/8 py-4">
    <Svg name={icon} className="size-[18px]" />
    <span className="text-[15px]/[19px] font-semibold">{children}</span>
  </Link>
);

export default function IncomingMoney() {
  return (
    <Screen glows={glowXl()} fade={FADE_XL} className="pt-8 pb-10">
      <div className="flex items-center justify-between">
        <Link href="/home" aria-label="Close" className="flex size-9 items-center justify-center rounded-full bg-fg/8">
          <Svg name="icon-close" className="size-4" />
        </Link>
        <span className="flex items-center gap-[6px] rounded-2xl bg-fg/10 px-3 py-[7px]">
          <Svg name="dot-active" className="size-[6px]" />
          <span className="text-[12px]/[15px] font-semibold">Salary rule matched</span>
        </span>
      </div>

      <div className="mt-9 flex flex-col gap-2">
        <div className="flex items-center gap-[6px]">
          <Svg name="icon-in-16" className="size-4" />
          <span className="text-[11px]/[14px] font-semibold text-mint">Money received</span>
        </div>
        <div className="flex items-end gap-2">
          <span className="text-[22px]/[28px] font-medium text-sage">KES</span>
          <span className="text-[56px]/[62px] font-bold tracking-[-0.04em]">50,000</span>
        </div>
        <p className="text-[14px]/[18px] text-muted"><Glyphs>{"From Acme Ltd · M-Pesa · just now"}</Glyphs></p>
      </div>

      <div className="mt-7 flex flex-col gap-3 rounded-[28px] bg-fg/7 p-[22px]">
        <div className="flex items-center justify-between">
          <p className="text-[18px]/[23px] font-semibold tracking-[-0.01em]">Split as usual?</p>
          <p className="text-[13px]/[16px] text-muted">5 cards</p>
        </div>
        <Bar segs={splitSegs()} h={8} />
        {CARDS.map((c, i) => (
          <div key={c.name} className="flex items-center gap-[10px]">
            <Svg name={c.dot} className="size-2" />
            <span className="min-w-px flex-1 text-[14px]/[18px] font-medium text-fg">{c.name}</span>
            <span className="text-[14px]/[18px] font-semibold">{AMOUNTS[i]}</span>
          </div>
        ))}
      </div>

      <div className="mt-5 flex items-center gap-3 rounded-[22px] bg-fg/7 py-[14px] pr-[14px] pl-[18px]">
        <div className="flex min-w-px flex-1 flex-col gap-[2px]">
          <p className="text-[15px]/[19px] font-semibold">Auto-approve from Acme Ltd</p>
          <p className="text-[12px]/[17px] text-muted">Split automatically next time and send me a receipt.</p>
        </div>
        <Toggle />
      </div>

      <BottomBar className="gap-3">
        <CtaButton lg href="/split-result">
          Confirm split
        </CtaButton>
        <div className="flex gap-3">
          <Secondary href="/rules/edit" icon="icon-edit">
            Edit once
          </Secondary>
          <Secondary href="/home" icon="icon-skip">
            Skip
          </Secondary>
        </div>
        <p className="text-center text-[12px]/[15px] text-muted">Skip keeps the money in Unallocated until you decide.</p>
      </BottomBar>
    </Screen>
  );
}
