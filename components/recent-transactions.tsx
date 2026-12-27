"use client";

import { Money, Glyphs } from "./ui";
import Link from "next/link";
import { useState } from "react";

export type Transaction = { id: number; title: string; sub: string; amount: string; income?: boolean };

const PAGE_SIZE = 5;

/** Home "Recent" list: 5 transactions per page with Previous / Next controls. */
export function RecentTransactions({ items }: { items: Transaction[] }) {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const start = page * PAGE_SIZE;
  const btn = "rounded-[20px] bg-fg/8 px-4 py-2 text-[13px]/[16px] font-semibold text-fg disabled:opacity-35";

  return (
    <div className="mt-7 flex flex-col gap-[6px]">
      <p className="px-6 text-[18px]/[23px] font-semibold tracking-[-0.01em] whitespace-nowrap text-fg">Recent</p>
      {items.slice(start, start + PAGE_SIZE).map((t) => (
        <Link key={t.id} href={`/activity/detail?id=${t.id}`} className="flex items-center gap-[14px] bg-fg/6 px-6 py-3">
          <div className="flex min-w-px flex-1 flex-col gap-[2px] whitespace-nowrap">
            <p className="text-[15px]/[19px] font-semibold text-fg"><Glyphs>{t.title}</Glyphs></p>
            <p className="text-[12px]/[15px] text-muted"><Glyphs>{t.sub}</Glyphs></p>
          </div>
          <p className={`text-[15px]/[19px] font-medium whitespace-nowrap ${t.income ? "text-mint" : "text-fg"}`}><Money>{t.amount}</Money></p>
        </Link>
      ))}
      {pages > 1 && (
        <nav aria-label="Recent transactions pages" className="mt-2 flex items-center justify-between px-6">
          <button type="button" className={btn} disabled={page === 0} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <span className="text-[12px]/[15px] text-muted">
            Page {page + 1} of {pages}
          </span>
          <button type="button" className={btn} disabled={page === pages - 1} onClick={() => setPage(page + 1)}>
            Next
          </button>
        </nav>
      )}
    </div>
  );
}
