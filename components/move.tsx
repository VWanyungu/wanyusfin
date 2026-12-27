"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Glyph, ICONS, PALETTE } from "./cards";
import { CtaButton, Svg, BottomBar } from "./ui";
import { toast } from "./toast";

type CardOption = { id: string; name: string; balance: number; icon: number; color: number; locked: boolean };
/** `icon` unset = the Unallocated pool. */
export type Option = { id: string; name: string; balance: number; icon?: string; grad: readonly [string, string]; locked: boolean };
const Icon = ({ option, className }: { option: Option; className: string }) => (option.icon ? <Glyph name={option.icon} className={className} /> : <Svg name="icon-unallocated" className={className} />);
const kes = (n: number) => n.toLocaleString("en-KE");

export function Select({ label, option, options, open, onToggle, onPick }: { label: string; option: Option; options: Option[]; open: boolean; onToggle: () => void; onPick: (id: string) => void }) {
  const [from, to] = option.grad;
  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label={`${label} card: ${option.name}. Change`}
        onClick={onToggle}
        className="on-color relative flex w-full items-center gap-[14px] overflow-hidden rounded-3xl p-[18px] text-left"
        style={{ background: `linear-gradient(160.86deg, ${from} 14.286%, ${to} 85.714%)` }}
      >
        <Svg name="sheen-select" className="absolute top-[-110px] left-[190px] size-[200px]" />
        <span className="relative flex size-[46px] shrink-0 items-center justify-center rounded-[23px] bg-fg/18">
          <Icon option={option} className="size-[22px]" />
        </span>
        <span className="relative flex min-w-px flex-1 flex-col gap-[2px]">
          <span className="text-[12px]/[15px] font-semibold text-fg/75">{label}</span>
          <span className="text-[17px]/[21px] font-semibold">{option.name}</span>
          <span className="text-[12px]/[15px] text-[#e7fff4cc]">KES {kes(option.balance)} available</span>
        </span>
        <Svg name="icon-chevron-down-w" className={`relative size-5 transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
      </button>
      <ul
        role="listbox"
        aria-label={`${label} card`}
        inert={!open}
        className={`absolute inset-x-0 top-full z-20 mt-2 flex max-h-[300px] overflow-y-auto [&>*]:shrink-0 origin-top flex-col rounded-3xl bg-surface p-2 shadow-[0_12px_32px_#000a] transition-[opacity,translate,scale,visibility] duration-200 ease-out motion-reduce:transition-none ${
          open ? "visible translate-y-0 scale-100 opacity-100" : "invisible -translate-y-2 scale-95 opacity-0"
        }`}
      >
        {options.map((o) => (
          <li key={o.id} role="option" aria-selected={o.id === option.id}>
            <button type="button" onClick={() => onPick(o.id)} className={`flex w-full items-center gap-3 rounded-[18px] px-3 py-[10px] text-left transition-colors hover:bg-fg/6 ${o.id === option.id ? "bg-[#10b98129]" : ""}`}>
              <span className="flex size-9 shrink-0 items-center justify-center rounded-[18px]" style={{ background: `linear-gradient(160deg, ${o.grad[0]}, ${o.grad[1]})` }}>
                <Icon option={o} className="size-[18px]" />
              </span>
              <span className="min-w-px flex-1 text-[15px]/[19px] font-semibold">{o.name}</span>
              <span className="text-[13px]/[16px] text-muted">KES {kes(o.balance)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Move money: pick From / To (or swap them), type an amount. */
export function MoveForm({ cards, unallocated, initialTo }: { cards: CardOption[]; unallocated: number; initialTo?: string }) {
  const router = useRouter();
  const options: Option[] = [
    { id: "unallocated", name: "Unallocated", balance: unallocated, grad: ["#3f4a45", "#1f2623"], locked: false },
    ...cards.map((c) => ({ ...c, grad: PALETTE[c.color], icon: ICONS[c.icon] })),
  ];
  const [from, setFrom] = useState("unallocated");
  const [to, setTo] = useState(cards.find((c) => c.id === initialTo)?.id ?? cards[0]?.id);
  const [open, setOpen] = useState<"from" | "to" | null>(null);
  const [digits, setDigits] = useState("");
  const [busy, setBusy] = useState(false);

  const source = options.find((o) => o.id === from) ?? options[0];
  const target = options.find((o) => o.id === to);
  const tooMuch = Number(digits) > source.balance;
  useEffect(() => {
    if (tooMuch) toast(`More than the KES ${kes(source.balance)} available in ${source.name}`, "error");
  }, [tooMuch, source.balance, source.name]);
  if (!target)
    return (
      <p className="mt-6 text-center text-[14px]/[20px] text-muted">
        <Link href="/wallet/new" className="font-semibold text-mint">
          Create a card
        </Link>{" "}
        to move money into.
      </p>
    );
  const amount = Number(digits);
  const over = tooMuch;
  const text = digits ? kes(amount) : "";

  const swap = () => {
    if (target.locked) return; // money can't move out of a locked card
    setFrom(target.id);
    setTo(source.id);
    setOpen(null);
  };
  // Picking the card already on the other side swaps the two.
  const pick = (side: "from" | "to") => (id: string) => {
    if (id === (side === "from" ? target.id : source.id)) swap();
    else (side === "from" ? setFrom : setTo)(id);
    setOpen(null);
  };

  async function move() {
    setBusy(true);
    const res = await fetch("/api/move", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ from: source.id, to, amount }) }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setBusy(false);
    if (!res?.ok) return toast(data?.error ?? "Could not reach the server. Try again.", "error");
    setDigits("");
    toast(`Moved KES ${kes(amount)} from ${source.name} to ${target!.name}`);
    router.refresh(); // new balances; stay here so the next move is one step away
  }

  return (
    <>
      {open && <button type="button" aria-label="Close card list" onClick={() => setOpen(null)} className="fixed inset-0 z-10 cursor-default" />}
      <div className="relative mt-6 flex flex-col gap-3">
        <Select label="From" option={source} options={options.filter((o) => !o.locked)} open={open === "from"} onToggle={() => setOpen(open === "from" ? null : "from")} onPick={pick("from")} />
        <Select label="To" option={target} options={options} open={open === "to"} onToggle={() => setOpen(open === "to" ? null : "to")} onPick={pick("to")} />
        <button type="button" aria-label="Swap from and to" disabled={target.locked} onClick={swap} className={`absolute top-[73px] left-[149px] z-10 flex size-11 items-center justify-center rounded-[22px] bg-fg transition-opacity duration-150 disabled:opacity-40 ${open ? "pointer-events-none opacity-0" : ""}`}>
          <Svg name="icon-swap" className="size-[22px]" />
        </button>
      </div>

      <div className="mt-6 flex flex-col items-center gap-[14px] rounded-[28px] bg-fg/7 px-5 pt-[26px] pb-[22px]">
        <label htmlFor="move-amount" className="text-[14px]/[18px] text-muted">
          Amount
        </label>
        <div className="flex max-w-full items-baseline gap-2">
          <span className="text-[20px]/[25px] font-medium text-sage">KES</span>
          <input
            id="move-amount"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder="0"
            value={text}
            onChange={(e) => setDigits(e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 9))}
            style={{ width: `${Math.max(text.length, 1) + 0.5}ch` }}
            className="min-w-0 bg-transparent text-[44px]/[55px] font-bold tracking-[-0.03em] text-fg caret-mint outline-none placeholder:text-fg/25"
          />
        </div>
      </div>
      <BottomBar>
        <CtaButton lg disabled={busy || !amount || over} onClick={move}>
          Move money
        </CtaButton>
      </BottomBar>
    </>
  );
}
