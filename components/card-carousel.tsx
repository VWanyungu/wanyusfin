import Link from "next/link";
import type { ReactNode } from "react";
import type { Card } from "@/lib/cards";
import { PALETTE, sentence } from "./cards";
import { Svg } from "./ui";

/** Home "My wallet" and All cards: swipe to pick a card and read its balance, tap to open it. */
export function CardCarousel({ cards, kes, head }: { cards: Card[]; kes: (n: number) => string; head?: ReactNode }) {
  return (
    <section className="mt-7 animate-rise motion-reduce:animate-none">
      {head ? (
        <div className="px-6">{head}</div>
      ) : (
        <div className="flex items-center justify-between px-6">
          <h2 className="text-[18px]/[23px] font-semibold tracking-[-0.01em] text-fg">My wallet</h2>
          <Link href="/wallet" className="text-[13px]/[16px] font-semibold text-sage">
            View all
          </Link>
        </div>
      )}
      <ul className="mt-3 flex snap-x snap-mandatory scroll-px-6 gap-3 overflow-x-auto px-6">
        {cards.map((c) => {
          const [from, to] = PALETTE[c.color];
          return (
            <li key={c.id} className="wallet-slide shrink-0 snap-start">
              {/* Double bezel: a glass tray holding the card. */}
              <Link href={`/wallet/${c.id}`} className="group block rounded-[32px] bg-fg/[0.05] p-1.5 ring-1 ring-fg/10 transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]">
                <div
                  className="on-color relative flex h-[212px] w-[250px] flex-col justify-between overflow-hidden rounded-[26px] p-5 text-fg shadow-[inset_0_1px_1px_rgba(255,255,255,0.22)]"
                  style={{
                    backgroundImage: `radial-gradient(130% 95% at 100% 0%, ${from} 0%, transparent 68%), radial-gradient(90% 70% at 0% 110%, ${to} 0%, transparent 75%), linear-gradient(#07100c, #07100c)`,
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="line-clamp-2 pt-1.5 text-[17px]/[21px] font-semibold tracking-[-0.02em]">{sentence(c.name)}</p>
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-fg/10 ring-1 ring-fg/10 transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:scale-105">
                      <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                        <path d="M7 17 17 7M8.5 7H17v8.5" />
                      </svg>
                    </span>
                  </div>
                  <div>
                    <p className="flex items-baseline gap-1.5 whitespace-nowrap tabular-nums">
                      <span className="text-[13px] font-medium text-fg/60">KES</span>
                      <span className="text-[34px]/[40px] font-light tracking-[-0.04em]">{kes(c.balance)}</span>
                    </p>
                    <div className="mt-3 flex items-center justify-between border-t border-fg/10 pt-3 text-fg/60">
                      <p className="text-[12px]/[15px] font-extrabold tracking-[-0.01em]">Wanyus</p>
                      <Svg name="icon-contactless" className="size-4" />
                    </div>
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
        {/* Room for the last card to snap to the left edge. */}
        <li aria-hidden className="w-[80px] shrink-0" />
      </ul>
    </section>
  );
}
