import Link from "next/link";
import type { ReactNode } from "react";
import { Header } from "./cards";
import { CtaButton, Screen, Spacer, Svg, Glyphs, BottomBar } from "./ui";

/** Round letter avatar. */
export const Letter = ({ c, size, text, tone = "text-fg" }: { c: string; size: number; text: number; tone?: string }) => (
  <span className="flex shrink-0 items-center justify-center bg-fg/10 font-semibold" style={{ width: size, height: size, borderRadius: size / 2, fontSize: text }}>
    <span className={tone}>{c}</span>
  </span>
);

/** "Favorites" / "Frequent" style row of avatars with labels. */
export const Faces = ({ items, size, text, label }: { items: [string, string, string?][]; size: number; text: number; label: number }) => (
  <div className="flex items-start justify-between">
    {items.map(([c, name, tone]) => (
      <div key={name} className="flex flex-col items-center gap-2">
        {c === "+" ? (
          <span className="flex items-center justify-center bg-fg/6" style={{ width: size, height: size, borderRadius: size / 2 }}>
            <Svg name="p-plus-22" className="size-[22px]" />
          </span>
        ) : (
          <Letter c={c} size={size} text={text} tone={tone} />
        )}
        <span className="font-medium text-mist" style={{ fontSize: label, lineHeight: `${Math.round(label * 1.26)}px` }}>
          {name}
        </span>
      </div>
    ))}
  </div>
);

/** Letter avatar + name/sub + trailing node. */
export const PayRow = ({ c, name, sub, size = 46, py = "py-[9px]", right }: { c: string; name: string; sub: string; size?: number; py?: string; right?: ReactNode }) => (
  <div className={`flex items-center gap-[14px] ${py}`}>
    <Letter c={c} size={size} text={16} />
    <div className="flex min-w-px flex-1 flex-col gap-[2px]">
      <p className="text-[15px]/[19px] font-semibold whitespace-nowrap">{name}</p>
      <p className="text-[12px]/[15px] whitespace-nowrap text-muted"><Glyphs>{sub}</Glyphs></p>
    </div>
    {right}
  </div>
);

/** Green tinted action row (Scheduled / new number). */
export const MintRow = ({ href, icon, iconSize = 22, title, sub, py = "py-[14px]", pad = "px-4" }: { href: string; icon: string; iconSize?: number; title: string; sub: string; py?: string; pad?: string }) => (
  <Link href={href} className={`flex items-center gap-3 rounded-[22px] bg-[#10b98124] ${pad} ${py}`}>
    <span className="flex size-11 shrink-0 items-center justify-center rounded-[22px] bg-[#10b98140]">
      <Svg name={icon} style={{ width: iconSize, height: iconSize }} />
    </span>
    <div className="flex min-w-px flex-1 flex-col gap-[2px]">
      <p className="text-[15px]/[19px] font-semibold whitespace-nowrap">{title}</p>
      <p className="text-[12px]/[15px] whitespace-nowrap text-leaf"><Glyphs>{sub}</Glyphs></p>
    </div>
    <Svg name="icon-chevron-right" className="size-5" />
  </Link>
);

/** Section header: title left, mint link right. */
export const ListHead = ({ title, link, href = "#" }: { title: string; link: string; href?: string }) => (
  <div className="flex items-center justify-between">
    <h2 className="text-[18px]/[23px] font-semibold tracking-[-0.01em]">{title}</h2>
    <Link href={href} className="text-[14px]/[18px] font-semibold text-mint">
      {link}
    </Link>
  </div>
);

/** Big amount readout: "Amount" label, KES + value. */
export const AmountBlock = ({ value, label = "Amount", kes = "text-[22px]/[28px]", num = "text-[52px]/[58px]" }: { value: string; label?: string; kes?: string; num?: string }) => (
  <div className="flex flex-col items-center gap-[6px] whitespace-nowrap">
    <p className="text-[13px]/[16px] text-muted">{label}</p>
    <div className="flex items-end gap-2">
      <span className={`${kes} font-medium text-sage`}>KES</span>
      <span className={`${num} font-bold tracking-[-0.04em]`}>{value}</span>
    </div>
  </div>
);

/** Gradient card picker shown on amount screens ("Pay from"). */
export const SourceSelect = ({ icon, name, sub, grad = ["rgb(13,148,136)", "rgb(19,78,74)"] as const, label = "Pay from", href }: { icon: string; name: string; sub: string; grad?: readonly [string, string]; label?: string; href: string }) => (
  <Link
    href={href}
    className="on-color relative flex items-center gap-[14px] overflow-hidden rounded-3xl px-4 py-[14px]"
    style={{ background: `linear-gradient(162.68deg, ${grad[0]} 14.286%, ${grad[1]} 85.714%)` }}
  >
    <Svg name="p-sheen-src" className="absolute top-[-120px] left-[190px] size-[200px]" />
    <span className="relative flex size-[42px] shrink-0 items-center justify-center rounded-[21px] bg-fg/18">
      <Svg name={icon} className="size-5" />
    </span>
    <div className="relative flex min-w-px flex-1 flex-col gap-[2px]">
      <p className="text-[12px]/[15px] font-semibold text-fg/75">{label}</p>
      <p className="text-[16px]/[20px] font-semibold">{name}</p>
      <p className="text-[12px]/[15px] text-[#e7fff4cc]"><Glyphs>{sub}</Glyphs></p>
    </div>
    <Svg name="p-chevdown-20" className="relative size-5" />
  </Link>
);

/** Compact keypad: 56px keys with a "." key, or `sm` 48px keys with a blank key (till / paybill entry). */
export function NumPad({ sm, alpha }: { sm?: boolean; alpha?: boolean }) {
  sm = sm || alpha;
  const key = sm ? "flex size-12 items-center justify-center rounded-3xl" : "flex size-14 items-center justify-center rounded-[28px] [@media(max-height:760px)]:size-11";
  const rows = [["1", "2", "3"], ["4", "5", "6"], ["7", "8", "9"], [alpha ? "ABC" : sm ? " " : ".", "0", ""]];
  return (
    <div className={`flex flex-col ${sm ? "gap-1" : "gap-[6px]"}`}>
      {rows.map((r, i) => (
        <div key={i} className="flex justify-between">
          {r.map((d, j) =>
            d === " " ? (
              <span key={j} className={key} />
            ) : d ? (
              <button key={d} type="button" className={`${key} bg-fg/8 ${d === "ABC" ? "text-[13px] font-semibold" : alpha ? "text-[22px] font-light" : "text-[24px] font-light"}`}>
                {d}
              </button>
            ) : (
              <button key={j} type="button" aria-label="Delete" className={key}>
                <Svg name={alpha ? "p-backspace-22" : "p-backspace-24"} className={alpha ? "size-[22px]" : "size-6"} />
              </button>
            ),
          )}
        </div>
      ))}
    </div>
  );
}

/** Recipient chip + big amount + source card + fee line + CTA + keypad (04c / 04e / 04g). */
export function AmountScreen({
  back,
  title,
  chip,
  value,
  fee,
  total,
  next,
  source,
  cta = "Review",
  children,
}: {
  back: string;
  title: string;
  chip: { c: string; name: string; sub: string; change: string };
  value: string;
  fee: string;
  total: string;
  next: string;
  source: { icon: string; name: string; sub: string };
  cta?: string;
  children?: ReactNode;
}) {
  return (
    <Screen className="pt-8 pb-7">
      <Header back={back} title={title} />
      <div className="mt-[14px] flex items-center gap-3 rounded-3xl bg-fg/7 py-[10px] pr-4 pl-3">
        <Letter c={chip.c} size={44} text={16} />
        <div className="flex min-w-px flex-1 flex-col gap-[2px] whitespace-nowrap">
          <p className="text-[15px]/[19px] font-semibold">{chip.name}</p>
          <p className="text-[12px]/[15px] text-muted"><Glyphs>{chip.sub}</Glyphs></p>
        </div>
        <Link href={chip.change} className="text-[13px]/[16px] font-semibold text-mint">
          Change
        </Link>
      </div>
      <div className="mt-4">
        <AmountBlock value={value} />
      </div>
      <div className="mt-[14px]">
        <SourceSelect href="/pay/source" icon={source.icon} name={source.name} sub={source.sub} />
      </div>
      <div className="mt-2 flex items-start justify-between text-[12px]/[15px] whitespace-nowrap">
        <p className="text-muted">{fee}</p>
        <p className="font-semibold text-mist">{total}</p>
      </div>
      <Spacer />
      <BottomBar className="gap-3">
        <NumPad />
        <CtaButton href={next}>{cta}</CtaButton>
      </BottomBar>
      {children}
    </Screen>
  );
}

/** 48×32 mini card used in pickers. */
export const Thumb = ({ grad }: { grad: readonly [string, string] }) => (
  <div className="relative h-8 w-12 shrink-0 overflow-hidden rounded-[7px]" style={{ background: `linear-gradient(138.37deg, ${grad[0]} 14.286%, ${grad[1]} 85.714%)` }}>
    <span className="absolute top-3 left-[6px] h-2 w-[10px] rounded-[2px] bg-[#e8c26a]" />
  </div>
);

/** Glow sets for status screens (same geometry as the compact default). */
const statusGlows = (deep: string, main: string) => [
  { src: deep, left: -100, top: -170, w: 300, h: 220, inset: "-40.91% -30%" },
  { src: main, left: 90, top: -150, w: 240, h: 200, inset: "-40% -33.33%" },
];
export const GLOW_RED = statusGlows("p-glow-red-deep", "p-glow-red-main");
export const GLOW_AMBER = statusGlows("p-glow-amber-deep", "p-glow-amber-main");

const TONES = {
  ok: { ring: "bg-[#10b9812e]", core: "bg-[#10b981]" },
  fail: { ring: "bg-[#f871712e]", core: "bg-[#f87171]" },
  wait: { ring: "bg-[#fbbf242e]", core: "bg-[#fbbf24]" },
} as const;

/** Result screen: 88px status badge, two-tone headline, subline, then children (receipt, buttons). */
export function StatusScreen({
  tone,
  icon,
  iconSize,
  lead,
  strong,
  sub,
  glows,
  children,
}: {
  tone: keyof typeof TONES;
  icon: string;
  iconSize: number;
  lead: string;
  strong: string;
  sub: string;
  glows?: Parameters<typeof Screen>[0]["glows"];
  children: ReactNode;
}) {
  const t = TONES[tone];
  return (
    <Screen glows={glows} className="items-center pt-8 pb-7">
      <span className={`mt-6 flex size-[88px] items-center justify-center rounded-[44px] ${t.ring}`}>
        <span className={`flex size-[60px] items-center justify-center rounded-[30px] ${t.core}`}>
          <Svg name={icon} style={{ width: iconSize, height: iconSize }} />
        </span>
      </span>
      <p className="mt-5 text-center text-[32px]/[38px] font-light tracking-[-0.03em]">
        {lead}
        <b className="font-extrabold">{strong}</b>
      </p>
      <p className="mt-2 text-center text-[14px]/[20px] text-muted"><Glyphs>{sub}</Glyphs></p>
      {children}
    </Screen>
  );
}

/** Label/value receipt panel. Rows are [label, value, bold?]. */
export const Receipt = ({ rows, bg = "bg-fg/7", className = "mt-[22px]" }: { rows: [string, string, boolean?][]; bg?: string; className?: string }) => (
  <div className={`flex w-full flex-col rounded-[28px] px-[18px] py-[6px] ${bg} ${className}`}>
    {rows.map(([k, v, bold]) => (
      <div key={k} className="flex items-center gap-3 py-[11px] whitespace-nowrap">
        <p className="min-w-px flex-1 text-[13px]/[16px] text-muted">{k}</p>
        <p className={bold ? "text-[16px]/[20px] font-bold" : "text-[14px]/[18px] font-semibold"}><Glyphs>{v}</Glyphs></p>
      </div>
    ))}
  </div>
);

/** Equal-width secondary buttons (Share / Save, Change card / Cancel). */
export const Actions2 = ({ items, className = "mt-3" }: { items: [string, string, string][]; className?: string }) => (
  <div className={`flex w-full gap-[10px] ${className}`}>
    {items.map(([icon, label, href]) => (
      <Link key={label} href={href} className="flex min-w-px flex-1 items-center justify-center gap-2 rounded-[26px] bg-fg/8 py-[15px]">
        <Svg name={icon} className="size-[18px]" />
        <span className="text-[14px]/[18px] font-semibold whitespace-nowrap">{label}</span>
      </Link>
    ))}
  </div>
);

/** Segmented control with any number of options; `on` is the selected index. With `onPick` it switches in place and the highlight slides. */
export const Seg = ({ items, on = 0, className = "", hrefs, onPick }: { items: string[]; on?: number; className?: string; hrefs?: string[]; onPick?: (i: number) => void }) => (
  <div className={`relative flex w-full gap-1 rounded-[22px] bg-fg/7 p-1 ${className}`}>
    {onPick && (
      <span
        aria-hidden
        className="absolute inset-y-1 left-1 rounded-[18px] bg-fg transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
        style={{ width: `calc((100% - ${4 * (items.length + 1)}px) / ${items.length})`, transform: `translateX(calc(${on} * (100% + 4px)))` }}
      />
    )}
    {items.map((t, i) => {
      const active = i === on ? (onPick ? "text-bg" : "bg-fg text-bg") : "text-sage";
      const cls = `relative min-w-px flex-1 rounded-[18px] py-[10px] text-center text-[13px]/[16px] font-semibold whitespace-nowrap transition-colors duration-300 ${active}`;
      if (onPick)
        return (
          <button key={t} type="button" aria-pressed={i === on} onClick={() => onPick(i)} className={cls}>
            <Glyphs>{t}</Glyphs>
          </button>
        );
      return hrefs?.[i] ? (
        <Link key={t} href={hrefs[i]} className={cls}>
          <Glyphs>{t}</Glyphs>
        </Link>
      ) : (
        <span key={t} className={cls}>
          <Glyphs>{t}</Glyphs>
        </span>
      );
    })}
  </div>
);

/** Small section label. */
export const Cap = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <p className={`text-[13px]/[16px] font-semibold whitespace-nowrap text-muted ${className}`}>{children}</p>
);
