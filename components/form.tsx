import type { ReactNode } from "react";
import { Svg } from "./ui";

/** Section with an 18px title and optional grey description. */
export const Section = ({ title, desc, children, gap = "gap-[14px]" }: { title: string; desc?: string; children: ReactNode; gap?: string }) => (
  <section className={`flex flex-col ${gap}`}>
    <div className="flex flex-col gap-1">
      <h2 className="text-[18px]/[23px] font-semibold tracking-[-0.01em]">{title}</h2>
      {desc && <p className="text-[12px]/[18px] text-muted">{desc}</p>}
    </div>
    {children}
  </section>
);

/** Label above an input (named Labeled: ui.tsx already has a KYC `Field`). */
export const Labeled = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex flex-col gap-2">
    <p className="text-[13px]/[16px] font-medium text-sage">{label}</p>
    {children}
  </div>
);

export const Input = ({ children, right }: { children: ReactNode; right?: ReactNode }) => (
  <div className="flex items-center gap-[10px] rounded-[18px] bg-fg/7 px-[18px] py-4">
    <p className="min-w-px flex-1 text-[16px]/[20px] font-medium">{children}</p>
    {right}
  </div>
);

export const Radio = ({ on }: { on?: boolean }) =>
  on ? (
    <span className="flex size-6 shrink-0 items-center justify-center rounded-xl bg-brand">
      <Svg name="check-14" className="size-[14px]" />
    </span>
  ) : (
    <span className="size-6 shrink-0 rounded-xl bg-fg/15" />
  );

export const Option = ({ title, desc, on }: { title: string; desc: string; on?: boolean }) => (
  <div className={`flex items-center gap-3 rounded-[20px] px-4 py-[14px] ${on ? "bg-[#10b98129]" : "bg-fg/7"}`}>
    <div className="flex min-w-px flex-1 flex-col gap-[2px]">
      <p className="text-[14px]/[18px] font-semibold">{title}</p>
      <p className={`text-[12px]/[17px] ${on ? "text-leaf" : "text-muted"}`}>{desc}</p>
    </div>
    <Radio on={on} />
  </div>
);

/** Small amount chip (live preview). */
export const Chip = ({ children, on }: { children: ReactNode; on?: boolean }) => (
  <span className={`rounded-[14px] px-3 py-[6px] text-[12px]/[15px] font-semibold ${on ? "bg-fg text-bg" : "bg-fg/10"}`}>{children}</span>
);

/** Quick-amount pill (Move money / Move out). */
export const Pill = ({ children, on, px = "px-4" }: { children: ReactNode; on?: boolean; px?: string }) => (
  <span className={`rounded-[20px] py-[9px] text-[13px]/[16px] font-semibold ${px} ${on ? "bg-fg text-bg" : "bg-fg/8"}`}>{children}</span>
);

/** Two-option segmented control; the second option is selected. */
export const Segment = ({ a, b }: { a: string; b: string }) => (
  <div className="flex gap-1 rounded-[22px] bg-fg/7 p-1">
    <span className="min-w-px flex-1 rounded-[18px] py-3 text-center text-[13px]/[16px] font-semibold text-sage">{a}</span>
    <span className="min-w-px flex-1 rounded-[18px] bg-fg py-3 text-center text-[13px]/[16px] font-semibold text-bg">{b}</span>
  </div>
);
