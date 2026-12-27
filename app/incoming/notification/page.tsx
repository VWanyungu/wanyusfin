import Link from "next/link";
import { Screen, Svg, Glyphs } from "@/components/ui";
import { FADE_XL, glowXl } from "@/components/split";

const Action = ({ href, primary, children }: { href: string; primary?: boolean; children: string }) => (
  <Link
    href={href}
    className={`flex min-w-px flex-1 items-center justify-center rounded-2xl py-[11px] text-[14px]/[18px] font-semibold ${primary ? "bg-brand text-ink" : "bg-fg/14"}`}
  >
    {children}
  </Link>
);

/** Lock-screen push notification (the date and time are the frame's static copy). */
export default function IncomingNotification() {
  return (
    <Screen flush glows={glowXl()} fade={FADE_XL} className="items-center px-4 pt-[110px] pb-10">
      <p className="text-[16px]/[20px] font-medium text-mist">Monday, 21 December</p>
      <p className="mt-1 text-[84px]/[90px] font-light tracking-[-0.04em]">07:36</p>
      <div className="mt-[120px] flex w-full flex-col gap-3 rounded-[28px] bg-fg/14 px-4 py-[14px]">
        <Link href="/incoming" className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <span className="flex size-[22px] items-center justify-center rounded-[7px] bg-brand">
              <Svg name="icon-in-14" className="size-[14px]" />
            </span>
            <span className="min-w-px flex-1 text-[13px]/[16px] font-medium text-fg">Wanyus FinApp</span>
            <span className="text-[12px]/[15px] text-sage">now</span>
          </div>
          <div className="flex flex-col gap-[3px]">
            <p className="text-[16px]/[20px] font-semibold">KES 50,000 received</p>
            <p className="text-[14px]/[20px] text-mist">
              <Glyphs>{"From Acme Ltd. Split as usual? Rent 20,000 · Food 10,000 · Transport 5,000 · Savings 10,000 · Emergency 5,000"}</Glyphs>
            </p>
          </div>
        </Link>
        <div className="flex gap-2">
          <Action primary href="/split-result">
            Confirm
          </Action>
          <Action href="/rules/edit">Edit once</Action>
          <Action href="/home">Skip</Action>
        </div>
      </div>
    </Screen>
  );
}
