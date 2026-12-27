"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Svg } from "./ui";

export type DropdownOption = [value: string, label: string];

/** A button that opens a listbox. Arrows move, Enter picks, Escape or a click outside closes. */
export function Dropdown({ label, value, options, onPick, className = "", menuClass = "top-full left-0 mt-2" }: { label: string; value: string; options: DropdownOption[]; onPick: (value: string) => void; className?: string; menuClass?: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const items = () => [...root.current!.querySelectorAll<HTMLButtonElement>('[role="option"]')];
  const trigger = () => root.current!.querySelector<HTMLButtonElement>("[aria-haspopup]")!;
  const picked = options.find(([v]) => v === value)?.[1] ?? options[0][1];

  useEffect(() => {
    if (!open) return;
    (root.current!.querySelector<HTMLButtonElement>('[aria-selected="true"]') ?? items()[0])?.focus({ preventScroll: true });
    // Not onBlur: Safari does not focus a clicked button, which would close the menu before the click.
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    addEventListener("pointerdown", outside);
    return () => removeEventListener("pointerdown", outside);
  }, [open]);

  const keys = (e: KeyboardEvent) => {
    if (!open) return;
    if (e.key === "Tab") return setOpen(false);
    if (e.key === "Escape") {
      setOpen(false);
      trigger().focus();
    }
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const all = items();
    all[(all.indexOf(document.activeElement as HTMLButtonElement) + step + all.length) % all.length].focus();
  };

  return (
    <div ref={root} className="relative" onKeyDown={keys}>
      <button type="button" aria-haspopup="listbox" aria-expanded={open} aria-label={`${label}: ${picked}`} onClick={() => setOpen(!open)} className={`flex items-center gap-[6px] rounded-[20px] py-[9px] pr-[10px] pl-[14px] text-[13px]/[16px] font-semibold whitespace-nowrap ${className}`}>
        <span className="max-w-28 truncate">{picked}</span>
        <span className={`transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""} ${className.includes("text-bg") ? "invert" : ""}`}>
          <Svg name="a-chev-14" className="size-[14px]" />
        </span>
      </button>
      <ul
        role="listbox"
        aria-label={label}
        inert={!open}
        className={`absolute z-30 flex max-h-[280px] w-48 origin-top flex-col overflow-y-auto rounded-3xl bg-surface p-2 duration-200 ease-out motion-reduce:transition-none [&>*]:shrink-0 ${menuClass} ${
          // Visibility transitions only on close: a menu still hidden on the first frame cannot take focus.
          open ? "visible translate-y-0 scale-100 opacity-100 transition-[opacity,translate,scale]" : "invisible -translate-y-2 scale-95 opacity-0 transition-[opacity,translate,scale,visibility]"
        }`}
      >
        {options.map(([v, text]) => (
          <li key={v} role="presentation">
            <button
              type="button"
              role="option"
              aria-selected={v === value}
              onClick={() => {
                setOpen(false);
                trigger().focus();
                if (v !== value) onPick(v);
              }}
              className={`w-full truncate rounded-[18px] px-3 py-[10px] text-left text-[14px]/[18px] font-semibold text-fg transition-colors hover:bg-fg/6 ${v === value ? "bg-[#10b98129]" : ""}`}
            >
              {text}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
