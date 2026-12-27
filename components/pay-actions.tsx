"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Svg } from "./ui";

const OPTIONS = [
  { icon: "icon-send", label: "Send", href: "/pay/send" },
  { icon: "icon-pay-till", label: "Pay Till", href: "/pay/send?mode=till" },
  { icon: "icon-pay-bill", label: "Pay Bill", href: "/pay/send?mode=paybill" },
];

/** "Pay" quick action: bursts into a tray with the three ways to pay. */
export function PayActions() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [open]);

  return (
    <div className="relative flex flex-col items-center">
      {open && (
        <>
          <button type="button" aria-label="Close pay options" tabIndex={-1} onClick={() => setOpen(false)} className="fixed inset-0 z-20 animate-menu-fade bg-black/60" />
          <div className="absolute bottom-full left-0 z-30 mb-3 flex origin-[36px_100%] animate-burst gap-3 rounded-[28px] bg-surface p-3 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.6)] ring-1 ring-fg/[0.08] motion-reduce:animate-none">
            {OPTIONS.map((o, i) => (
              <Link key={o.href} href={o.href} className="flex animate-burst flex-col items-center gap-2 motion-reduce:animate-none" style={{ animationDelay: `${80 + i * 50}ms` }}>
                <span className="flex size-[68px] items-center justify-center rounded-[20px] bg-fg/8">
                  <Svg name={o.icon} className="size-6" />
                </span>
                <span className="text-[12px]/[15px] font-medium whitespace-nowrap text-mist">{o.label}</span>
              </Link>
            ))}
          </div>
        </>
      )}
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`relative flex flex-col items-center gap-[10px] ${open ? "z-30" : ""}`}>
        <span className={`flex size-14 items-center justify-center rounded-[28px] transition-colors duration-500 ${open ? "bg-fg text-bg" : "bg-fg/8 text-fg"}`}>
          {open ? (
            <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="size-6">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          ) : (
            <Svg name="icon-pay" className="size-6" />
          )}
        </span>
        <span className="text-[12px]/[15px] font-medium whitespace-nowrap text-mist">Pay</span>
      </button>
    </div>
  );
}
