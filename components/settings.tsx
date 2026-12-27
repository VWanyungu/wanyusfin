import Link from "next/link";
import type { ReactNode } from "react";
import { Toggle } from "./split";
import { Svg, Glyphs } from "./ui";

/** Rounded panel holding a list of SRows. */
export const Group = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`flex w-full flex-col rounded-[26px] bg-fg/7 px-4 py-1 ${className}`}>{children}</div>
);

const ICON_BG = { default: "bg-fg/8", green: "bg-[#10b9812e]", red: "bg-[#f8717124]" } as const;

/**
 * Settings list row: 38px icon, title (+ optional sub), then one trailer:
 * `toggle` (on/off switch), `action` (red text), or `value` (+ chevron). Chevron shows unless `toggle`/`action`/`chev={false}`.
 */
export function SRow({
  icon,
  title,
  sub,
  subClass = "text-muted",
  value,
  toggle,
  control,
  action,
  chev = true,
  tone = "default",
  href,
}: {
  icon: string;
  title: string;
  sub?: string;
  subClass?: string;
  value?: string;
  toggle?: boolean;
  /** A working switch, in place of the static `toggle`. */
  control?: ReactNode;
  action?: string;
  chev?: boolean;
  tone?: keyof typeof ICON_BG;
  href?: string;
}) {
  const body = (
    <>
      <span className={`flex size-[38px] shrink-0 items-center justify-center rounded-[19px] ${ICON_BG[tone]}`}>
        <Svg name={icon} className="size-[17.48px]" />
      </span>
      <div className="flex min-w-px flex-1 flex-col gap-px whitespace-nowrap">
        <p className={`text-[15px]/[19px] font-semibold ${tone === "red" ? "text-danger" : ""}`}>{title}</p>
        {sub && <p className={`text-[12px]/[15px] ${subClass}`}><Glyphs>{sub}</Glyphs></p>}
      </div>
      {value && <span className="text-[13px]/[16px] font-medium whitespace-nowrap text-sage">{value}</span>}
      {action && <span className="text-[13px]/[16px] font-semibold whitespace-nowrap text-danger">{action}</span>}
      {toggle !== undefined && <Toggle on={toggle} />}
      {control}
      {chev && toggle === undefined && !control && !action && tone !== "red" && <Svg name="s-chev-18" className="size-[18px] shrink-0" />}
    </>
  );
  const cls = "flex w-full items-center gap-3 py-[11px]";
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
