"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useState, type ComponentProps, type ReactNode } from "react";
import { Glyph, ICONS, PALETTE, WalletCard } from "./cards";
import { Labeled } from "./form";
import { Toggle } from "./split";
import { CtaButton, Svg, BottomBar } from "./ui";
import { toast } from "./toast";
import { byPhone, formatPhone, fromKey, loosensLock, parsePayee, payeeDetail, payeeKey, PAY_MODES, type PayMode } from "@/lib/phone";

/** Asks for the PIN in a modal before a lock is loosened. */
function PinPrompt({ busy, onPin, onClose }: { busy: boolean; onPin: (pin: string) => void; onClose: () => void }) {
  const [pin, setPin] = useState("");
  return (
    <dialog ref={(d) => { if (d && !d.open) d.showModal(); }} onClose={onClose} aria-label="Enter your PIN" className="m-auto w-[300px] rounded-[28px] bg-surface p-5 text-fg backdrop:bg-black/70">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onPin(pin);
          setPin("");
        }}
      >
        <p className="text-[17px]/[21px] font-semibold">Enter your PIN to unlock</p>
        <input autoFocus type="password" inputMode="numeric" autoComplete="off" aria-label="PIN" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} className="mt-3 w-full rounded-[18px] bg-fg/8 px-4 py-3 text-center text-[22px]/[28px] tracking-[0.4em] outline-none focus:ring-1 focus:ring-mint" />
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={onClose} className="flex-1 rounded-[20px] bg-fg/8 py-3 text-[14px]/[18px] font-semibold">Cancel</button>
          <button type="submit" disabled={pin.length < 4 || busy} className="flex-1 rounded-[20px] bg-brand py-3 text-[14px]/[18px] font-semibold text-ink disabled:opacity-40">Unlock</button>
        </div>
      </form>
    </dialog>
  );
}

const PAY_LABELS: Record<PayMode, string> = { send: "Phone", pochi: "Pochi", till: "Till", paybill: "Paybill" };

/** A chip's text for a stored payee entry. */
function payeeLabel(key: string) {
  const p = fromKey(key);
  if (!p) return `${key} (no number)`;
  if (byPhone(p.mode)) return `${PAY_LABELS[p.mode]} ${formatPhone(p.number)}`;
  return p.account ? `${payeeDetail(p)} · ${p.account}` : payeeDetail(p);
}

const MODES = ["No spending", "Certain payees only"];
const field = "min-w-px flex-1 bg-transparent text-[16px]/[20px] font-medium text-fg caret-mint outline-none placeholder:text-fg/25";
const box = "flex items-center gap-[10px] rounded-[18px] bg-fg/7 px-[18px] py-4 focus-within:ring-2 focus-within:ring-mint/60";

export type CardDraft = { name: string; purpose: string; icon: number; color: number; lockOn: boolean; mode: number; payees: string[] };

export const Switch = ({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className="shrink-0 rounded-[14px]">
    <Toggle on={on} />
  </button>
);

const TitleRow = ({ title, on, onChange }: { title: string; on: boolean; onChange: (v: boolean) => void }) => (
  <div className="flex items-center gap-[10px]">
    <h2 className="text-[17px]/[21px] font-semibold tracking-[-0.01em] whitespace-nowrap">{title}</h2>
    <span className="rounded-[10px] bg-fg/8 px-2 py-[3px] text-[9px]/[11px] font-semibold text-sage">Optional</span>
    <div className="min-w-px flex-1" />
    <Switch on={on} onChange={onChange} label={title} />
  </div>
);

/** Next keeps a left page mounted, hidden. A new key on leaving means the next visit starts from the beginning. */
export function CardEditor(props: ComponentProps<typeof Editor>) {
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => () => setVisit((v) => v + 1), []);
  return <Editor key={`${props.id} ${visit}`} {...props} />;
}

/** Live card preview + name, purpose, icon + colour and lock sections, shared by New card and Edit card. */
/** `id` set = PATCH that card, unset = create a new one. */
function Editor({ id, initial, balance, cta, children }: { id?: string; initial: CardDraft; balance: string; cta: string; children?: ReactNode }) {
  const router = useRouter();
  const [d, setD] = useState(initial);
  const [adding, setAdding] = useState(false);
  const [kind, setKind] = useState<PayMode>("send");
  const [number, setNumber] = useState("");
  const [account, setAccount] = useState("");
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const set = <K extends keyof CardDraft>(k: K, v: CardDraft[K]) => setD((p) => ({ ...p, [k]: v }));

  const name = d.name.trim();
  const addPayee = () => {
    const p = parsePayee(kind, number, account, "");
    if (typeof p === "string") return toast(p, "error");
    const key = payeeKey(p);
    if (!d.payees.some((x) => x.toLowerCase() === key.toLowerCase())) set("payees", [...d.payees, key]);
    setNumber("");
    setAccount("");
    setAdding(false);
  };

  async function save(pin?: string) {
    if (id && pin === undefined && loosensLock(initial, d)) return setAsking(true);
    setBusy(true);
    const body = { name, purpose: d.purpose.trim(), icon: d.icon, color: d.color, min: null, lockOn: d.lockOn, mode: d.mode, payees: d.payees, pin };
    const res = await fetch(id ? `/api/cards/${id}` : "/api/cards", { method: id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const json = await res?.json().catch(() => null);
    if (!res?.ok) {
      setBusy(false);
      toast(json?.error ?? "Could not reach the server. Try again.", "error");
      return;
    }
    // ?from=cards|split: opened from an onboarding screen, so go back there.
    const from = new URLSearchParams(location.search).get("from");
    router.push(from === "cards" || from === "split" ? `/${from}` : id ? `/wallet/${id}` : "/wallet");
    router.refresh();
  }

  return (
    <>
      <div className="mt-6">
        <WalletCard grad={PALETTE[d.color]} name={name || "New card"} icon={ICONS[d.icon]} amount={balance} />
      </div>

      <div className="mt-7 flex flex-col gap-4">
        <Labeled label="Card name">
          <label className={box}>
            <input aria-label="Card name" value={d.name} maxLength={20} placeholder="e.g. Rent" onChange={(e) => set("name", e.target.value)} className={field} />
          </label>
        </Labeled>
        <Labeled label="Purpose">
          <label className={box}>
            <input aria-label="Purpose" value={d.purpose} maxLength={60} placeholder="What is this card for?" onChange={(e) => set("purpose", e.target.value)} className={field} />
          </label>
        </Labeled>
      </div>

      <div className="mt-6 flex flex-col gap-[14px]">
        <p className="text-[13px]/[16px] font-medium text-sage">Icon and color</p>
        <div role="radiogroup" aria-label="Icon" className="flex items-start justify-between">
          {ICONS.map((n, i) => (
            <button key={n} type="button" role="radio" aria-checked={i === d.icon} aria-label={n.split("-")[1]} onClick={() => set("icon", i)} className={`flex size-12 items-center justify-center rounded-3xl ${i === d.icon ? "bg-fg" : "bg-fg/8"}`}>
              <Glyph name={n} className={`size-[22px] ${i === d.icon ? "text-bg" : "text-fg"}`} />
            </button>
          ))}
        </div>
        <div role="radiogroup" aria-label="Color" className="flex items-center justify-between">
          {PALETTE.map((g, i) => (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={i === d.color}
              aria-label={`Color ${i + 1}`}
              onClick={() => set("color", i)}
              className={`flex items-center justify-center ${i === d.color ? "size-12 rounded-3xl" : "size-[38px] rounded-[19px]"}`}
              style={{ background: `linear-gradient(126.87deg, ${g[0]} 14.286%, ${g[1]} 85.714%)` }}
            >
              {i === d.color && <Svg name="icon-check-22" className="size-[22px]" />}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-4">
        <TitleRow title="Lock spending" on={d.lockOn} onChange={(v) => set("lockOn", v)} />
        {d.lockOn && (
          <>
            <div role="radiogroup" aria-label="Lock mode" className="flex gap-1 rounded-[22px] bg-fg/7 p-1">
              {MODES.map((m, i) => (
                <button key={m} type="button" role="radio" aria-checked={i === d.mode} onClick={() => set("mode", i)} className={`min-w-px flex-1 rounded-[18px] py-3 text-center text-[13px]/[16px] font-semibold ${i === d.mode ? "bg-fg text-bg" : "text-sage"}`}>
                  {m}
                </button>
              ))}
            </div>
            {d.mode === 1 && (
              <>
                <div className="flex flex-wrap gap-2">
                  {d.payees.map((p) => (
                    <span key={p} className="flex items-center gap-2 rounded-[20px] bg-[#10b98129] py-[9px] pr-3 pl-[14px]">
                      <span className="text-[13px]/[16px] font-semibold whitespace-nowrap text-mint">{payeeLabel(p)}</span>
                      <button type="button" aria-label={`Remove ${payeeLabel(p)}`} onClick={() => set("payees", d.payees.filter((x) => x !== p))}>
                        <Svg name="icon-close-14" className="size-[14px]" />
                      </button>
                    </span>
                  ))}
                  {adding ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        addPayee();
                      }}
                      className="flex w-full flex-col gap-2"
                    >
                      <div role="radiogroup" aria-label="Payee type" className="flex gap-1 rounded-[22px] bg-fg/7 p-1">
                        {PAY_MODES.map((m) => (
                          <button key={m} type="button" role="radio" aria-checked={m === kind} onClick={() => setKind(m)} className={`min-w-px flex-1 rounded-[18px] py-2 text-[13px]/[16px] font-semibold ${m === kind ? "bg-fg text-bg" : "text-sage"}`}>
                            {PAY_LABELS[m]}
                          </button>
                        ))}
                      </div>
                      <div className={box}>
                        <input autoFocus aria-label={byPhone(kind) ? "Phone number" : `${PAY_LABELS[kind]} number`} placeholder={byPhone(kind) ? "07…" : `${PAY_LABELS[kind]} number`} inputMode="numeric" value={number} onChange={(e) => setNumber(e.target.value)} className={field} />
                      </div>
                      {kind === "paybill" && (
                        <div className={box}>
                          <input aria-label="Account number" placeholder="Account number" maxLength={13} value={account} onChange={(e) => setAccount(e.target.value)} className={field} />
                        </div>
                      )}
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setAdding(false)} className="flex-1 rounded-[20px] bg-fg/8 py-3 text-[13px]/[16px] font-semibold">
                          Cancel
                        </button>
                        <button type="submit" className="flex-1 rounded-[20px] bg-fg py-3 text-[13px]/[16px] font-semibold text-bg">
                          Add
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button type="button" onClick={() => setAdding(true)} className="flex items-center gap-[6px] rounded-[20px] bg-fg/8 py-[9px] pr-[14px] pl-3">
                      <Svg name="icon-plus-14" className="size-[14px]" />
                      <span className="text-[13px]/[16px] font-semibold whitespace-nowrap">Add payee</span>
                    </button>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </div>

      {asking && <PinPrompt busy={busy} onPin={save} onClose={() => setAsking(false)} />}

      <BottomBar className="gap-3">
        <CtaButton lg disabled={!name || busy} onClick={() => save()}>
          {busy ? "Saving…" : cta}
        </CtaButton>
        {children}
      </BottomBar>
    </>
  );
}

/** The card page's Lock / Unlock circle. Unlocking goes back to "listed payees only" when the card has a list. */
export function LockButton({ id, card }: { id: string; card: CardDraft & { min: number | null } }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const locked = card.lockOn && card.mode === 0;
  const next = !locked ? { lockOn: true, mode: 0 } : card.payees.length ? { lockOn: true, mode: 1 } : { lockOn: false, mode: 0 };

  async function flip(pin?: string) {
    if (pin === undefined && loosensLock(card, { ...card, ...next })) return setAsking(true);
    setBusy(true);
    const res = await fetch(`/api/cards/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...card, ...next, pin }) }).catch(() => null);
    if (res?.ok) {
      toast(!locked ? `${card.name} locked` : next.lockOn ? `${card.name} now pays listed payees only` : `${card.name} unlocked`);
      setAsking(false);
      router.refresh();
    } else toast((await res?.json().catch(() => null))?.error ?? "Could not reach the server. Try again.", "error");
    setBusy(false);
  }

  return (
    <>
    {asking && <PinPrompt busy={busy} onPin={flip} onClose={() => setAsking(false)} />}
    <button type="button" aria-pressed={locked} disabled={busy} onClick={() => flip()} className="flex flex-col items-center gap-[10px] disabled:opacity-40">
      <span className={`flex size-16 items-center justify-center rounded-[32px] ${locked ? "bg-mint/25" : "bg-fg/8"}`}>
        <Svg name="icon-lock-24" className="size-6" />
      </span>
      <span className="text-[12px]/[15px] font-medium text-mist">{locked ? "Unlock" : "Lock"}</span>
    </button>
    </>
  );
}
