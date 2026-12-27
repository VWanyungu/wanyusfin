"use client";

import Form from "next/form";
import Link from "next/link";
import { useRef, useState } from "react";
import { Dropdown, type DropdownOption as Option } from "./dropdown";
import { Svg } from "./ui";

const CHIP = "rounded-[20px] text-[13px]/[16px] font-semibold whitespace-nowrap";
const ROUND = "flex size-9 items-center justify-center rounded-full bg-fg/8";

/** Title row, search box and filter chips. Every control is a URL param, so the page does the filtering. */
export function ActivityFilters({ q, filters }: { q: string; filters: { name: string; all: string; value: string; options: Option[] }[] }) {
  const [search, setSearch] = useState(!!q);
  const none = !q && filters.every((f) => !f.value);
  const form = useRef<HTMLFormElement>(null);

  return (
    <Form ref={form} action="/activity" replace scroll={false}>
      <div className="mt-5 flex w-full items-center justify-between">
        <h1 className="text-[30px]/[38px] font-extrabold tracking-[-0.03em]">Activity</h1>
        <div className="flex gap-2">
          <button type="button" aria-label="Search" aria-expanded={search} onClick={() => setSearch(!search)} className={ROUND}>
            <Svg name="a-search" className="size-[18px]" />
          </button>
          <Link href="/activity/insights" aria-label="Insights" className={ROUND}>
            <Svg name="icon-chart-22" className="size-[18px]" />
          </Link>
          <Link href="/activity/statements" aria-label="Statements" className={ROUND}>
            <Svg name="a-filter" className="size-[18px]" />
          </Link>
        </div>
      </div>

      {/* Stays mounted when closed, so a filter change keeps the search. */}
      <input type="search" name="q" defaultValue={q} hidden={!search} ref={(el) => { if (search && !q) el?.focus(); }} aria-label="Search activity" placeholder="Search name, reference or note" enterKeyHint="search" maxLength={60} className="mt-3 w-full rounded-[20px] bg-fg/8 px-4 py-[10px] text-[14px]/[18px] outline-mint placeholder:text-muted" />

      <div className="relative z-10 mt-[14px] flex flex-wrap gap-[6px]">
        <Link href="/activity" replace scroll={false} onClick={() => setSearch(false)} aria-current={none ? "true" : undefined} className={`${CHIP} px-[14px] py-[9px] ${none ? "bg-fg text-bg" : "bg-fg/8"}`}>
          All
        </Link>
        {filters.map((f, i) => (
          <div key={f.name}>
            <input type="hidden" name={f.name} defaultValue={f.value} />
            <Dropdown
              label={f.name}
              value={f.value}
              options={[["", f.all], ...f.options]}
              // The last menu opens leftwards so it stays inside the frame.
              menuClass={`top-full mt-2 ${i === filters.length - 1 ? "right-0" : "left-0"}`}
              className={f.value ? "bg-fg text-bg" : "bg-fg/8"}
              onPick={(value) => {
                const input = form.current!.elements.namedItem(f.name) as HTMLInputElement;
                input.value = value;
                form.current!.requestSubmit();
              }}
            />
          </div>
        ))}
      </div>
    </Form>
  );
}
