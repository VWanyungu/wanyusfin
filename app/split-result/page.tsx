import Link from "next/link";
import { Bold, CtaButton, Screen, Svg, Title, Money, Glyphs, BottomBar } from "@/components/ui";
import { Avatar, CARDS, FADE_XL, glowXl } from "@/components/split";

const RESULTS = [
  ["15,000", "35,000", "+KES 20,000"],
  ["8,200", "18,200", "+KES 10,000"],
  ["3,100", "8,100", "+KES 5,000"],
  ["20,000", "30,000", "+KES 10,000"],
  ["42,000", "47,000", "+KES 5,000"],
];
const RECEIPT = [["Rule", "Salary"], ["Source", "Acme Ltd · M-Pesa"], ["Time", "21 Dec, 07:36"], ["Reference", "SLK4X9R2PQ"]];

export default function SplitResult() {
  return (
    <Screen glows={glowXl(10)} fade={FADE_XL} className="pt-8 pb-10">
      <div className="flex flex-col gap-[14px]">
        <div className="flex size-16 items-center justify-center rounded-[32px] bg-fg">
          <Svg name="icon-check-30" className="size-[30px]" />
        </div>
        <p className="mt-5 text-[14px]/[18px] text-sage">Split complete</p>
        <Title size={36} lh={42}>
          <Bold>KES 50,000</Bold> split
          <br />
          across 5 cards
        </Title>
      </div>

      <div className="mt-6 flex flex-col gap-1 rounded-[28px] bg-fg/7 px-[18px] py-3">
        {CARDS.map((c, i) => (
          <div key={c.name} className="flex items-center gap-[14px] py-[10px]">
            <Avatar card={c} size={44} rounded={22} />
            <div className="flex min-w-px flex-1 flex-col gap-[2px]">
              <p className="text-[15px]/[19px] font-semibold">{c.name}</p>
              <div className="flex items-center gap-[6px] text-[12px]/[15px]">
                <span className="text-faint">{RESULTS[i][0]}</span>
                <Svg name="icon-arrow-12" className="size-3" />
                <span className="font-medium text-mist">{RESULTS[i][1]}</span>
              </div>
            </div>
            <span className="text-[15px]/[19px] font-semibold text-mint"><Money>{RESULTS[i][2]}</Money></span>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-col gap-[10px] px-1 text-[13px]/[16px]">
        {RECEIPT.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between">
            <span className="text-muted">{k}</span>
            <span className="font-medium text-fg"><Glyphs>{v}</Glyphs></span>
          </div>
        ))}
      </div>

      <BottomBar className="gap-3">
        <CtaButton lg href="/home">
          Done
        </CtaButton>
        <Link href="/home" className="flex items-center justify-center rounded-[28px] bg-fg/8 py-4 text-[15px]/[19px] font-semibold">
          View cards
        </Link>
        <Link href="/history" className="flex items-center justify-center gap-[6px] pt-2 text-[13px]/[16px] font-medium text-sage">
          <Svg name="icon-undo-16" className="size-4" />
          <Glyphs>{"Undo split · available for 24 hours"}</Glyphs>
        </Link>
      </BottomBar>
    </Screen>
  );
}
