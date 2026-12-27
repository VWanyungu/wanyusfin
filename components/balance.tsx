"use client";

import { useState } from "react";
import { Svg } from "./ui";
import { toast } from "./toast";

/** Home balance card: eye toggle hides the amount, copy icon copies the Paybill number. */
export function BalanceCard({ amount, cents, paybill }: { amount: string; cents: string; paybill: string }) {
  const [hidden, setHidden] = useState(false);

  const copy = () => {
    navigator.clipboard
      ?.writeText(paybill)
      .then(() => toast("Paybill number copied"))
      .catch(() => toast("Could not copy. Copy it by hand.", "error"));
  };

  return (
    <div className="relative flex flex-col items-center gap-2 rounded-[28px] bg-fg/7 px-5 pt-8 pb-[26px]">
      <p className="text-[14px]/[18px] text-muted">Total balance</p>
      <p className="text-[36px]/[45px] font-bold tracking-[-0.03em] whitespace-nowrap text-fg">
        {hidden ? (
          "KES ••••••"
        ) : (
          <>
            KES {amount}
            <span className="text-faint">{cents}</span>
          </>
        )}
      </p>
      <button type="button" onClick={copy} aria-label="Copy Paybill number" className="flex items-center gap-[6px]">
        <Svg name="icon-copy" className="size-[14px]" />
        <span className="text-[13px]/[16px] font-medium text-sage">Paybill {paybill}</span>
      </button>
      <button
        type="button"
        onClick={() => setHidden(!hidden)}
        aria-label={hidden ? "Show balance" : "Hide balance"}
        aria-pressed={hidden}
        className="absolute top-[14px] right-[14px] flex size-9 items-center justify-center rounded-[18px] bg-fg/8"
      >
        <Svg name="icon-eye" className="size-[18px]" />
      </button>
    </div>
  );
}
