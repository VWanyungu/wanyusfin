"use client";

import { Svg } from "./ui";
import { toast } from "./toast";

/** Labelled value with a button that copies it. */
export function CopyDetail({ label, value, className = "" }: { label: string; value: string; className?: string }) {

  const copy = () => {
    navigator.clipboard
      ?.writeText(value)
      .then(() => toast(`${label} copied`))
      .catch(() => toast("Could not copy. Copy it by hand.", "error"));
  };

  return (
    <div className={`flex w-full items-center gap-[10px] rounded-[22px] bg-fg/7 py-3 pr-3 pl-[18px] ${className}`}>
      <div className="flex min-w-px flex-1 flex-col gap-[2px] whitespace-nowrap">
        <p className="text-[13px]/[16px] font-medium text-muted">{label}</p>
        <p className="text-[20px]/[25px] font-bold tracking-[0.02em]">{value}</p>
      </div>
      <button type="button" onClick={copy} aria-label={`Copy ${label.toLowerCase()}`} className="flex items-center gap-[6px] rounded-[18px] bg-[#10b9812e] py-[9px] pr-[14px] pl-3 text-[12px]/[15px] font-semibold text-mint">
        <Svg name="m-copy-15" className="size-[15px]" />
        Copy
      </button>
    </div>
  );
}
