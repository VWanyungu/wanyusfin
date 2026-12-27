import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { MenuButton } from "./menu";

// Icons with fixed colours that vanish on the light background (see globals.css).
const INK = new Set("t3-activity t4-profile a-doc-20 a-filter a-receipt-18 a-repeat-18 a-search a-spend-14 a-tx-out arrow-knob backspace-26 backspace-28 chevron-left chevrons dot-unallocated icon-archive-white icon-bell icon-book-22 icon-bus-22 icon-cart-22 icon-cds icon-check-22 icon-check-30 icon-chevron-down-w icon-close icon-contactless icon-dir-out icon-drag icon-edit icon-emergency icon-eye icon-food icon-heart-18 icon-heart-22 icon-home-18 icon-home-22 icon-more icon-plus-14 icon-record-16 icon-rent-22 icon-rent icon-savings icon-shield-22 icon-skip icon-spf icon-split-across icon-swap icon-transport icon-unallocated icon-undo-16b lock-16-dark p-add-22 p-backspace-22 p-backspace-24 p-bill p-chevdown-20 p-close-18 p-close p-flash p-food-20 p-image p-pause-18 p-pin-dots p-refresh-18 p-save-18 p-search-22 p-send p-share-18 p-split-22 p-swap-18 p-till-16 p-till-18 p-till s-bell s-bigpay s-card s-currency s-doc s-face s-failed s-help s-in s-linked s-lock s-mail s-moon s-phone2 s-privacy s-profile s-sms s-split s-timer".split(" "));
const PALE = new Set("a-chev-14b biometric dot-savings-mint dot7-savings fingerprint-54 icon-chart-22 icon-dir-mmf p-topup-22".split(" "));

/** Static SVG exported from Figma (public/svg). */
export function Svg({ name, className = "", style }: { name: string; className?: string; style?: CSSProperties }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img alt="" src={`/svg/${name}.svg`} className={`block max-w-none ${INK.has(name) ? "svg-ink " : PALE.has(name) ? "svg-pale " : ""}${className}`} style={style} />;
}

type Glow = { src: string; left: number; top: number; w: number; h: number; inset: string };
type Fade = { top: number; h: number; stop: number };

const COMPACT_GLOWS: Glow[] = [
  { src: "glow-deep", left: -100, top: -170, w: 300, h: 220, inset: "-40.91% -30%" },
  { src: "glow-emerald", left: 90, top: -150, w: 240, h: 200, inset: "-40% -33.33%" },
];
const COMPACT_FADE: Fade = { top: 30, h: 180, stop: 90 };

/** The 390-wide, full-height frame: black bg, emerald glow at the top, fading to black. */
export function Screen({
  glows = COMPACT_GLOWS,
  fade = COMPACT_FADE,
  className = "pt-8 pb-7",
  flush,
  children,
}: {
  glows?: Glow[];
  fade?: Fade;
  className?: string;
  /** No side padding: sections add their own (home dashboard). */
  flush?: boolean;
  children: ReactNode;
}) {
  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-[390px] flex-col overflow-clip bg-bg pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] has-[[data-bar]]:pb-0">
      {glows.map((g) => (
        <div key={g.src} className="absolute" style={{ left: g.left, top: g.top, width: g.w, height: g.h }}>
          <div className="absolute" style={{ inset: g.inset }}>
            <Svg name={g.src} className="size-full" />
          </div>
        </div>
      ))}
      <div
        className="absolute left-0 w-full"
        style={{
          top: fade.top,
          height: fade.h,
          background: `linear-gradient(to bottom, transparent, var(--color-bg) ${fade.stop}%)`,
        }}
      />
      <div className={`relative flex flex-1 flex-col has-[>[data-bar]]:pb-0 ${flush ? "" : "px-6"} ${className}`}>{children}</div>
    </main>
  );
}

/** A screen's action buttons, pinned to the bottom edge. Must be a direct child of `Screen`. */
export const BottomBar = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div data-bar className={`sticky bottom-0 z-10 -mx-6 mt-auto flex w-[calc(100%+3rem)] shrink-0 flex-col bg-gradient-to-t from-bg from-85% to-transparent px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] ${className}`}>
    {children}
  </div>
);

/** Glow set shared by the PIN screens (create, confirm, unlock). */
export const PIN_GLOWS = [
  { src: "glow-deep-pin", left: -90, top: -150, w: 300, h: 260, inset: "-34.62% -30%" },
  { src: "glow-emerald-pin", left: 70, top: -130, w: 260, h: 230, inset: "-34.78% -30.77%" },
  { src: "glow-highlight-pin", left: 120, top: -90, w: 160, h: 140, inset: "-50% -43.75%" },
];

export const Wordmark = () => <p className="text-[16px]/[20px] font-semibold tracking-[-0.01em] text-fg">Wanyus FinApp</p>;

export const Spacer = () => <div className="min-h-px flex-1" />;

export function Title({ size, lh, children }: { size: number; lh: number; children: ReactNode }) {
  return (
    <h1
      className="font-light tracking-[-0.03em] whitespace-nowrap text-fg"
      style={{ fontSize: size, lineHeight: `${lh}px` }}
    >
      {children}
    </h1>
  );
}

export const Bold = ({ children }: { children: ReactNode }) => <b className="font-extrabold">{children}</b>;

export const Body = ({ children, className = "", lh = 20 }: { children: ReactNode; className?: string; lh?: number }) => (
  <p className={`text-[14px] text-muted ${className}`} style={{ lineHeight: `${lh}px` }}>
    {children}
  </p>
);

export { MenuButton } from "./menu";

/** Menu button + optional Skip, with the 6-step dash progress full width below. */
export function StepHeader({ back, done, skip }: { back: string; done: number; skip?: string }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        {skip && (
          <Link href={skip} className="text-[13px]/[16px] font-semibold text-sage">
            Skip
          </Link>
        )}
        <MenuButton back={back} />
      </div>
      <div className="my-2 flex gap-[6px]">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className={`h-1 min-w-px flex-1 rounded-[2px] ${i < done ? "bg-mint" : "bg-fg/18"}`} />
        ))}
      </div>
    </div>
  );
}

/** Pill CTA with the circular arrow. `lg` = 64px (sign-up screens), default = 60px. */
export function CtaButton({
  href,
  onClick,
  children,
  lg,
  disabled,
}: {
  /** Navigates. Without it the pill is a <button> that calls `onClick` (client components only). */
  href?: string;
  onClick?: () => void;
  children: ReactNode;
  lg?: boolean;
  disabled?: boolean;
}) {
  const size = lg ? "h-16 rounded-[32px] p-2 pl-7" : "h-[60px] rounded-[30px] p-[6px] pl-7";
  const cls = `flex w-full shrink-0 items-center justify-between ${size} ${disabled ? "bg-fg/10 text-muted" : "bg-brand text-ink"}`;
  const body = (
    <>
      <span className="text-[16px]/[20px] font-semibold">{children}</span>
      <span className={`flex size-12 items-center justify-center rounded-3xl ${disabled ? "bg-fg/8" : "bg-[#03110c24]"}`}>
        <Svg name={disabled ? "arrow-right-muted" : "arrow-right"} className="size-5" />
      </span>
    </>
  );
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} disabled={disabled} className={cls}>
      {body}
    </button>
  );
}

export const TextLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <Link href={href} className="flex justify-center pt-[14px] pb-[6px] text-[14px]/[18px] font-semibold text-sage">
    {children}
  </Link>
);

const ROWS = [["1", "2", "3"], ["4", "5", "6"], ["7", "8", "9"]];

/** Numeric keypad. `lg` = 72px keys (PIN screen), default = 64px. `onBiometric` adds the fingerprint key. */
export function Keypad({ lg, onKey, onBiometric }: { lg?: boolean; onKey?: (k: string) => void; onBiometric?: () => void }) {
  const key = lg ? "size-[72px] rounded-[36px] text-[28px]" : "size-16 rounded-[32px] text-[26px] [@media(max-height:760px)]:size-12 [@media(max-height:760px)]:text-[22px]";
  const digit = (d: string) => (
    <button key={d} type="button" onClick={onKey && (() => onKey(d))} className={`flex items-center justify-center bg-fg/8 font-light text-fg ${key}`}>
      {d}
    </button>
  );
  return (
    <div className={`flex flex-col ${lg ? "gap-[14px]" : "gap-[10px] [@media(max-height:760px)]:gap-1"}`}>
      {ROWS.map((r, i) => (
        <div key={i} className="flex justify-between">
          {r.map(digit)}
        </div>
      ))}
      <div className="flex justify-between">
        {onBiometric ? (
          <button type="button" aria-label="Biometrics" onClick={onBiometric} className={`flex items-center justify-center bg-[#10b98124] ${key}`}>
            <Svg name="biometric" className="size-7" />
          </button>
        ) : (
          <div className={key} />
        )}
        {digit("0")}
        <button type="button" aria-label="Delete" onClick={onKey && (() => onKey("del"))} className={`flex items-center justify-center ${key}`}>
          <Svg name={lg ? "backspace-28" : "backspace-26"} className={lg ? "size-7" : "size-[26px]"} />
        </button>
      </div>
    </div>
  );
}

export const Cursor = ({ h = 22 }: { h?: number }) => <span className="block w-[2px] bg-mint" style={{ height: h }} />;

export const Verified = () => (
  <span className="flex size-6 shrink-0 items-center justify-center rounded-xl bg-brand">
    <Svg name="check-13" className="size-[13px]" />
  </span>
);

/** Labelled input row (KYC). */
export function Field({
  label,
  value,
  active,
  verified,
  cursor,
}: {
  label: string;
  value: string;
  active?: boolean;
  verified?: boolean;
  cursor?: boolean;
}) {
  return (
    <div className="flex items-center gap-[10px] rounded-[20px] bg-fg/8 py-[11px] pr-4 pl-[18px]">
      <div className="flex min-w-px flex-1 flex-col gap-[3px]">
        <span className={`text-[10px]/[13px] font-semibold ${active ? "text-mint" : "text-muted"}`}>{label}</span>
        <div className="flex items-center gap-[2px]">
          <span className="text-[18px]/[23px] font-medium tracking-[0.01em] text-fg">{value}</span>
          {cursor && <Cursor />}
        </div>
      </div>
      {verified && <Verified />}
    </div>
  );
}

export const Note = ({ children }: { children: ReactNode }) => (
  <div className="flex items-center gap-2 rounded-[18px] bg-[#10b9811f] px-[14px] py-[11px]">
    <Svg name="info" className="size-4" />
    <p className="min-w-px flex-1 text-[12px] leading-[17px] font-medium text-leaf">{children}</p>
  </div>
);

/** A signed amount ("+KES 5"): the sign is drawn as an icon, centred on the figures. */
export function Money({ children }: { children: string }) {
  const [, sign, rest] = /^([+−-])(.*)$/.exec(children) ?? [];
  if (!sign) return children;
  return (
    <span className="inline-flex items-center gap-[3px]">
      <svg role="img" aria-label={sign === "+" ? "plus" : "minus"} viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" className="size-[0.7em] shrink-0">
        <path d={sign === "+" ? "M6 1.5v9M1.5 6h9" : "M1.5 6h9"} />
      </svg>
      {rest}
    </span>
  );
}

/** Text such as "A → B" or "Card · Today": arrows and dot separators are drawn, centred on the words. */
export function Glyphs({ children }: { children: string }) {
  const parts = children.split(/ (→|·) /);
  if (parts.length === 1) return children;
  return (
    <span>
      {parts.map((p, i) =>
        p === "→" ? (
          <svg key={i} role="img" aria-label="to" viewBox="0 0 16 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mx-[0.4em] inline-block h-[0.75em] w-[1em] align-middle">
            <path d="M1.5 6h13M9.5 1.5 14.5 6l-5 4.5" />
          </svg>
        ) : p === "·" ? (
          <span key={i} aria-hidden className="mx-[0.5em] inline-block size-[3px] rounded-full bg-current align-middle" />
        ) : (
          p
        ),
      )}
    </span>
  );
}
