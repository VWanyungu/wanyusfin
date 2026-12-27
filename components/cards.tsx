import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { MenuButton, Svg, Money, Glyphs } from "./ui";
import { Radio } from "./form";
import { CARDS } from "./split";

/** Card gradients: the five split cards plus lime. */
export const PALETTE = [...CARDS.map((c) => c.grad), ["rgb(132,204,22)", "rgb(63,98,18)"]] as const;

export const ICONS = ["icon-home-22", "icon-cart-22", "icon-bus-22", "icon-shield-22", "icon-heart-22", "icon-book-22"];

/** Card icon painted in the current text colour (the exported SVGs have fixed, inconsistent strokes). */
export const Glyph = ({ name, className = "" }: { name: string; className?: string }) => {
  const mask = `url(/svg/${name}.svg) center / contain no-repeat`;
  return <span aria-hidden className={`block bg-current ${className}`} style={{ mask, WebkitMask: mask }} />;
};

const CHIP_LINES = ["top-3 left-0 h-px w-[46px]", "top-6 left-0 h-px w-[46px]", "top-0 left-[15px] h-9 w-px", "top-0 left-[30px] h-9 w-px"];

export const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

/** The 216px wallet card. `icon` sits left of the name; `note` is the small caption above the brand. */
export function WalletCard({
  grad,
  name,
  icon,
  amount,
  note,
  className = "",
  style,
}: {
  grad: readonly [string, string];
  name: string;
  icon?: string;
  amount: string;
  note?: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={`on-color relative flex h-[216px] w-full flex-col justify-between overflow-hidden rounded-3xl px-6 py-[22px] ${className}`}
      style={{ background: `linear-gradient(139.9deg, ${grad[0]} 14.286%, ${grad[1]} 85.714%)`, ...style }}
    >
      <Svg name="sheen-1" className="absolute top-[-150px] left-[170px] size-[300px]" />
      <Svg name="sheen-2" className="absolute top-[110px] left-[-110px] size-[260px]" />
      <Svg name="sheen-3" className="absolute top-[120px] left-[230px] size-[120px]" />
      <div className="relative flex items-center justify-between">
        <span className="flex items-center gap-2">
          {icon && (ICONS.includes(icon) ? <Glyph name={icon} className="size-[18px] text-fg" /> : <Svg name={icon} className="size-[18px]" />)}
          <span className="text-[15px]/[19px] font-semibold">{sentence(name)}</span>
        </span>
        <span className="text-[20px]/[25px] font-medium tracking-[-0.01em]">{amount}</span>
      </div>
      <div className="relative flex items-end justify-between">
        <div className="relative flex items-center gap-[14px]">
          <div
            className="relative h-9 w-[46px] shrink-0 overflow-hidden rounded-[7px]"
            style={{ background: "linear-gradient(133.78deg, rgb(243,226,160) 14.286%, rgb(184,146,58) 85.714%)" }}
          >
            {CHIP_LINES.map((c) => (
              <span key={c} className={`absolute bg-[#5a421073] ${c}`} />
            ))}
          </div>
          <Svg name="icon-contactless" className="size-6" />
        </div>
        <span className="flex flex-col items-end gap-[3px]">
          {note && <span className="text-[11px]/[14px] font-medium text-fg/80">{note}</span>}
          <span className="text-[14px]/[18px] font-extrabold tracking-[-0.02em]">Wanyus</span>
        </span>
      </div>
    </div>
  );
}

/** Title on the left; optional "more" button and the menu (or close) on the right. */
export const Header = ({ back, title, more, close, moreIcon = "icon-more", moreLabel = "More", end }: { back: string; title: string; more?: string; close?: boolean; moreIcon?: string; moreLabel?: string; end?: ReactNode }) => (
  <div className="flex items-center justify-between gap-3">
    <p className="min-w-0 text-[18px]/[23px] font-semibold tracking-[-0.01em]">{title}</p>
    <div className="flex shrink-0 items-center gap-2">
      {more ? (
        <Link href={more} aria-label={moreLabel} className="flex size-9 items-center justify-center rounded-full bg-fg/8">
          <Svg name={moreIcon} className="size-[18px]" />
        </Link>
      ) : (
        end
      )}
      {close ? (
        <Link href={back} aria-label="Close" className="flex size-9 items-center justify-center rounded-full bg-fg/8">
          <Svg name="p-close" className="size-[18px]" />
        </Link>
      ) : (
        <MenuButton back={back} />
      )}
    </div>
  </div>
);

/** Pay / Move money / Edit / Lock circles. No `pay` for a card that cannot be spent from. */
export function Actions({ pay, move, edit, lock }: { pay?: string; move: string; edit: string; lock?: ReactNode }) {
  const items = [
    ...(pay ? [["icon-send", "Pay", pay]] : []),
    ["icon-move-money", "Move money", move],
    ["icon-edit-24", "Edit", edit],
    ...(lock ? [] : [["icon-lock-24", "Lock", "#"]]),
  ];
  return (
    <div className="flex items-start justify-between">
      {items.map(([icon, label, href]) => (
        <Link key={label} href={href} className="flex flex-col items-center gap-[10px]">
          <span className="flex size-16 items-center justify-center rounded-[32px] bg-fg/8">
            <Svg name={icon} className="size-6" />
          </span>
          <span className="text-[12px]/[15px] font-medium text-mist">{label}</span>
        </Link>
      ))}
      {lock}
    </div>
  );
}

/** History block: heading + children (Day and Tx rows). */
export const History = ({ children }: { children: ReactNode }) => (
  <section className="flex flex-col gap-1">
    <h2 className="text-[18px]/[23px] font-semibold tracking-[-0.01em]">History</h2>
    {children}
  </section>
);

export const Day = ({ children }: { children: string }) => (
  <p className="pt-3 text-[12px]/[15px] font-semibold text-muted">{children}</p>
);

const TX = {
  in: ["bg-[#10b98129]", "icon-dir-in", "text-mint"],
  out: ["bg-fg/8", "icon-dir-out", ""],
  mmf: ["bg-[#a7f3d029]", "icon-dir-mmf", "text-pale"],
} as const;

export function Tx({ kind, name, sub, amount }: { kind: keyof typeof TX; name: string; sub: string; amount: string }) {
  const [bg, icon, tone] = TX[kind];
  return (
    <div className="flex items-center gap-[14px] py-2">
      <span className={`flex size-[46px] shrink-0 items-center justify-center rounded-[23px] ${bg}`}>
        <Svg name={icon} className="size-5" />
      </span>
      <div className="flex min-w-px flex-1 flex-col gap-[2px]">
        <p className="text-[15px]/[19px] font-semibold"><Glyphs>{name}</Glyphs></p>
        <p className="text-[12px]/[15px] text-muted"><Glyphs>{sub}</Glyphs></p>
      </div>
      <span className={`text-[15px]/[19px] font-medium whitespace-nowrap ${tone}`}><Money>{amount}</Money></span>
    </div>
  );
}

/** Destination row with an icon avatar and a radio (archive / move out). */
export const Choice = ({ icon, name, sub, on }: { icon: string; name: string; sub: string; on?: boolean }) => (
  <div className={`flex items-center gap-[14px] rounded-[22px] py-[14px] pr-[18px] pl-[14px] ${on ? "bg-[#10b98129]" : "bg-fg/7"}`}>
    <span className="flex size-11 shrink-0 items-center justify-center rounded-[22px] bg-fg/8">
      <Svg name={icon} className="size-[22px]" />
    </span>
    <div className="flex min-w-px flex-1 flex-col gap-[2px]">
      <p className="text-[15px]/[19px] font-semibold">{name}</p>
      <p className={`text-[12px]/[15px] ${on ? "text-leaf" : "text-muted"}`}><Glyphs>{sub}</Glyphs></p>
    </div>
    <Radio on={on} />
  </div>
);
