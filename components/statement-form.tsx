"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Cap, Seg } from "./pay";
import { Toggle } from "./split";
import { toast } from "./toast";
import { BottomBar, CtaButton, Glyphs, Spacer, Svg } from "./ui";

const FORMATS = ["PDF", "CSV"];
type Period = "this" | "last" | "custom";

const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) => (
  <button type="button" aria-pressed={on} onClick={onClick} className={`rounded-[20px] px-[14px] py-[9px] text-[13px]/[16px] font-semibold whitespace-nowrap ${on ? "bg-fg text-bg" : "bg-fg/8"}`}>
    {children}
  </button>
);

const file = (id: number) => `/api/statements?id=${id}`;

export function StatementForm({ cards, exports, periods }: { cards: { id: string; name: string }[]; exports: { id: number; label: string; format: string; tx_count: number; saved: boolean }[]; periods: Record<"this" | "last", readonly [string, string]> }) {
  const router = useRouter();
  const [format, setFormat] = useState(0);
  const [period, setPeriod] = useState<Period>("this");
  const [custom, setCustom] = useState(periods.this);
  const [card, setCard] = useState("");
  const [fees, setFees] = useState(true);
  const [notes, setNotes] = useState(true);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    const [from, to] = period === "custom" ? custom : periods[period];
    setBusy(true);
    const res = await fetch("/api/statements", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ format: FORMATS[format], from, to, card, fees, notes }) }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setBusy(false);
    if (!res?.ok) return toast(data?.error ?? "Could not reach the server. Try again.", "error");
    const a = document.createElement("a");
    a.href = file(data.id);
    a.download = "";
    a.click();
    router.refresh(); // the new row under Recent exports
  };

  return (
    <>
      <Cap className="mt-4">Format</Cap>
      <Seg className="mt-2" items={FORMATS} on={format} onPick={setFormat} />
      <Cap className="mt-[14px]">Period</Cap>
      <div className="mt-2 flex gap-2">
        {([["this", "This month"], ["last", "Last month"], ["custom", "Custom"]] as const).map(([p, t]) => (
          <Chip key={p} on={period === p} onClick={() => setPeriod(p)}>
            {t}
          </Chip>
        ))}
      </div>
      {period === "custom" && (
        <div className="mt-2 flex gap-2">
          {(["From", "To"] as const).map((t, i) => (
            <label key={t} className="flex min-w-px flex-1 flex-col gap-[2px] rounded-[18px] bg-fg/8 px-[14px] py-2 text-[11px]/[14px] font-semibold text-muted">
              {t}
              <input
                type="date"
                value={custom[i]}
                max={periods.this[1]}
                onChange={(e) => setCustom(i ? [custom[0], e.target.value] : [e.target.value, custom[1]])}
                className="w-full bg-transparent text-[14px]/[18px] text-fg outline-none [color-scheme:dark] [[data-theme=light]_&]:[color-scheme:light]"
              />
            </label>
          ))}
        </div>
      )}
      <Cap className="mt-[14px]">Cards</Cap>
      <div className="mt-2 flex flex-wrap gap-2">
        {[{ id: "", name: "All cards" }, ...cards].map((c) => (
          <Chip key={c.id} on={card === c.id} onClick={() => setCard(c.id)}>
            {c.name}
          </Chip>
        ))}
      </div>

      <div className="mt-[14px] flex w-full flex-col rounded-[24px] bg-fg/7 px-4 py-1">
        {([["Include fees", fees, setFees], ["Include notes and categories", notes, setNotes]] as const).map(([t, on, set]) => (
          <button key={t} type="button" role="switch" aria-checked={on} onClick={() => set(!on)} className="flex items-center py-3 text-left">
            <span className="text-[14px]/[18px] font-semibold whitespace-nowrap">{t}</span>
            <Spacer />
            <Toggle on={on} />
          </button>
        ))}
      </div>

      <Cap className="mt-[14px]">Recent exports</Cap>
      <div className="mt-1 flex w-full flex-col">
        {!exports.length && <p className="py-[7px] text-[13px]/[16px] text-muted">No exports yet.</p>}
        {exports.map((e) => (
          <div key={e.id} className="flex w-full items-center gap-3 py-[7px] whitespace-nowrap">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-[22px] bg-fg/8">
              <Svg name="a-doc-20" className="size-[20.24px]" />
            </span>
            <div className="flex min-w-px flex-1 flex-col gap-[2px]">
              <p className="truncate text-[14px]/[18px] font-semibold">
                <Glyphs>{e.label}</Glyphs>
              </p>
              <p className="text-[12px]/[15px] text-muted">
                <Glyphs>{`${e.format} · ${e.tx_count} transactions`}</Glyphs>
              </p>
            </div>
            {/* Exports made before their filters were saved cannot be rebuilt. */}
            {e.saved && (
              <a href={file(e.id)} download aria-label={`Download ${e.label}`} className="-m-2 p-2">
                <Svg name="a-download-20" className="size-5" />
              </a>
            )}
          </div>
        ))}
      </div>

      <Spacer />
      <BottomBar>
        <CtaButton onClick={run} disabled={busy}>{`Export ${FORMATS[format]}`}</CtaButton>
      </BottomBar>
    </>
  );
}
