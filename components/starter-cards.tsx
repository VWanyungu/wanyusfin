"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { PALETTE } from "./cards";
import { CtaButton, Spacer, Svg, Glyphs, BottomBar } from "./ui";
import { toast } from "./toast";

const STARTERS = [
  { name: "Rent", sub: "Monthly rent", icon: 0, color: 0, lockOn: false, from: "rgb(16, 185, 129)", to: "rgb(6, 95, 70)" },
  { name: "Food", sub: "Groceries and meals", icon: 1, color: 1, lockOn: false, from: "rgb(13, 148, 136)", to: "rgb(19, 78, 74)" },
  { name: "Transport", sub: "Fares and fuel", icon: 2, color: 2, lockOn: false, from: "rgb(52, 211, 153)", to: "rgb(15, 118, 110)" },
  { name: "Savings", sub: "Set aside for later", icon: 4, color: 3, lockOn: false, from: "rgb(20, 184, 166)", to: "rgb(6, 78, 59)" },
  { name: "Emergency", sub: "Locked · no spending", icon: 3, color: 4, lockOn: true, from: "rgb(36, 68, 58)", to: "rgb(7, 18, 15)", dim: true },
];

/** `existing` = the user's active cards: listed ticked and not created again, the user's own ones after the starters. */
export function StarterPicker({ existing }: { existing: { name: string; color: number }[] }) {
  const router = useRouter();
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  const has = (name: string) => existing.some((e) => same(e.name, name));
  const own = existing.filter((e) => !STARTERS.some((s) => same(s.name, e.name)));
  const rows = [...STARTERS, ...own.map((e) => ({ name: e.name, sub: "", from: PALETTE[e.color][0], to: PALETTE[e.color][1], dim: false }))];
  const [skipped, setSkipped] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  // Next keeps a left page mounted, hidden: don't come back to a dead Continue button.
  useLayoutEffect(() => () => setBusy(false), []);

  async function submit() {
    if (busy) return;
    setBusy(true);
    // One at a time so the wallet keeps this order.
    for (const { name, icon, color, lockOn } of STARTERS.filter((s) => !has(s.name) && !skipped.includes(s.name))) {
      const body = JSON.stringify({ name, purpose: "", icon, color, min: null, lockOn, mode: 0, payees: [] });
      const res = await fetch("/api/cards", { method: "POST", headers: { "Content-Type": "application/json" }, body }).catch(() => null);
      // 409 = already created (a retry after a partial failure).
      if (!res?.ok && res?.status !== 409) {
        toast(`Could not create the ${name} card. Try again.`, "error");
        return setBusy(false);
      }
    }
    router.push("/split");
    router.refresh();
  }

  return (
    <>
      <div className="mt-4 flex max-h-[380px] flex-col gap-2 overflow-y-auto [&>*]:shrink-0">
        {rows.map((c) => {
          const on = has(c.name) || !skipped.includes(c.name);
          return (
            <button
              key={c.name}
              type="button"
              role="checkbox"
              aria-checked={on}
              disabled={has(c.name)}
              onClick={() => setSkipped(on ? [...skipped, c.name] : skipped.filter((n) => n !== c.name))}
              className={`flex items-center gap-3 rounded-[22px] py-3 pr-4 pl-[14px] text-left ${on ? "bg-[#10b98124]" : "bg-fg/7"}`}
            >
              <span className="relative h-[34px] w-[52px] shrink-0 overflow-hidden rounded-[7px]" style={{ backgroundImage: `linear-gradient(138.918deg, ${c.from} 14.286%, ${c.to} 85.714%)` }}>
                <span className="absolute top-[12.92px] left-[6.24px] h-[9.18px] w-[11.44px] rounded-[2px] bg-[#e8c26a]" />
              </span>
              <span className="flex min-w-px flex-1 flex-col gap-[2px] whitespace-nowrap">
                <span className="text-[16px]/[20px] font-semibold text-fg">{c.name}</span>
                <span className={`text-[12px]/[15px] ${c.dim ? "text-muted" : "text-leaf"}`}><Glyphs>{has(c.name) ? "Already in your wallet" : c.sub}</Glyphs></span>
              </span>
              <span className={`flex size-6 items-center justify-center rounded-lg ${on ? "bg-brand" : "border border-fg/28"}`}>
                {on && <Svg name="check-14" className="size-[14px]" />}
              </span>
            </button>
          );
        })}
      </div>
      <Link href="/wallet/new?from=cards" className="mt-2 flex items-center justify-center gap-2 rounded-[20px] border border-dashed border-fg/18 py-[14px]">
        <Svg name="plus" className="size-4" />
        <span className="text-[13px]/[16px] font-semibold text-mint">Add your own card</span>
      </Link>
      <Spacer />
      <BottomBar>
        <CtaButton disabled={busy} onClick={submit}>
        Continue
      </CtaButton>
      </BottomBar>
    </>
  );
}
