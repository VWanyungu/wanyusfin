"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useState, useSyncExternalStore, type ComponentProps } from "react";
import { typeDigit, useDigits } from "./auth";
import { PinConfirm } from "./pin-confirm";
import { Header, ICONS, PALETTE } from "./cards";
import { Select, type Option } from "./move";
import { AmountBlock, Receipt, StatusScreen } from "./pay";
import { CARDS } from "./split";
import { toast } from "./toast";
import { Bold, BottomBar, CtaButton, Screen, Spacer, Svg, Title } from "./ui";
import { byPhone, PAY_MODES, parsePayee, payeeDetail, type Payee, type PayMode } from "@/lib/phone";

type CardOption = { id: string; name: string; balance: number; icon: number; color: number; locked: boolean };
// Contact Picker API: Chrome on Android (and iOS Safari behind a flag). Not in the DOM typings.
type Contacts = { select(props: ("name" | "tel")[], options?: { multiple?: boolean }): Promise<{ name?: string[]; tel?: string[] }[]> };

const contactsApi = () => ("ContactsManager" in window ? (navigator as Navigator & { contacts?: Contacts }).contacts : undefined);
const noSubscribe = () => () => {};
const COPY: Record<PayMode, { tab: string; title: string; ask: [string, string] }> = {
  send: { tab: "Send", title: "Send money", ask: ["Who are you", "sending to?"] },
  pochi: { tab: "Pochi", title: "Pochi la Biashara", ask: ["Whose Pochi", "are you paying?"] },
  till: { tab: "Till", title: "Buy goods", ask: ["Which till", "are you paying?"] },
  paybill: { tab: "Paybill", title: "Pay bill", ask: ["Which bill", "are you paying?"] },
};
const TILE: Record<PayMode, { icon: string; grad: readonly [string, string] }> = {
  send: { icon: "p-send", grad: CARDS[0].grad },
  pochi: { icon: "icon-wallet", grad: CARDS[3].grad },
  till: { icon: "p-till", grad: CARDS[1].grad },
  paybill: { icon: "p-bill", grad: CARDS[2].grad },
};
const keyOf = (p: Payee) => `${p.mode} ${p.number} ${p.account}`;
const field = "min-w-0 flex-1 bg-transparent text-[16px]/[20px] text-fg caret-mint outline-none placeholder:text-fg/40";
const fieldBox = "flex items-center gap-[10px] rounded-[22px] bg-fg/8 px-[18px] py-[17px] focus-within:ring-1 focus-within:ring-mint";
const kes = (n: number) => n.toLocaleString("en-KE");
const label = "text-[13px]/[16px] font-semibold text-muted";

/** Next keeps a left page mounted, hidden. A new key on leaving means the next visit starts from the beginning. */
export function SendForm(props: ComponentProps<typeof Form>) {
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => () => setVisit((v) => v + 1), []);
  return <Form key={visit} {...props} />;
}

/** Pick the mode and who, how much and from where, check it, then confirm with the PIN. */
function Form({ initialMode, defaultFrom, initialTo, cards, unallocated, favourites, frequent }: { initialMode: PayMode; defaultFrom?: string | null; initialTo?: Payee; cards: CardOption[]; unallocated: number; favourites: Payee[]; frequent: Payee[] }) {
  const router = useRouter();
  const options: Option[] = [
    ...cards.map((c) => ({ ...c, grad: PALETTE[c.color], icon: ICONS[c.icon] })),
    { id: "unallocated", name: "Unallocated", balance: unallocated, grad: ["#3f4a45", "#1f2623"] as const, locked: false },
  ].filter((o) => !o.locked);
  const canPick = useSyncExternalStore(noSubscribe, () => !!contactsApi(), () => false);
  const [step, setStep] = useState<"who" | "amount" | "review" | "pin" | "done">(initialTo ? "amount" : "who");
  const [mode, setMode] = useState<PayMode>(initialMode);
  const [to, setTo] = useState<Payee>(initialTo ?? { mode: "send", number: "", account: "", name: "" });
  const [account, setAccount] = useState("");
  const [query, setQuery] = useState("");
  const [numbers, setNumbers] = useState<Payee[]>([]); // a picked contact with several numbers
  const [digits, setDigits] = useState("");
  const [from, setFrom] = useState(defaultFrom ?? options[0].id);
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState("");
  const [editing, setEditing] = useState(""); // keyOf the row whose nickname form is open
  const [nickname, setNickname] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<{ id: number; status: "pending" | "completed" | "failed"; reference?: string | null; problem?: string | null }>({ id: 0, status: "pending" });

  const source = options.find((o) => o.id === from) ?? options[0];
  const amount = Number(digits);
  const detail = to.number && payeeDetail(to);
  const who = to.name || detail;
  const sub = [to.name && detail, to.account && `Acc ${to.account}`].filter(Boolean).join(" · ") || "M-Pesa";

  const switchMode = (m: PayMode) => {
    setMode(m);
    setQuery("");
    setAccount("");
    setNumbers([]);
  };
  const choose = (p: Payee) => {
    setTo(p);
    setNumbers([]);
    setStep("amount");
  };

  async function pickContact() {
    try {
      const [c] = (await contactsApi()!.select(["name", "tel"], { multiple: false })) ?? [];
      if (!c) return; // closed without picking
      const found = new Map<string, Payee>();
      for (const tel of c.tel ?? []) {
        const p = parsePayee(mode, tel, "", c.name?.[0]);
        if (typeof p !== "string") found.set(p.number, p);
      }
      const phones = [...found.values()];
      if (!phones.length) return toast("That contact has no Kenyan mobile number", "error");
      if (phones.length === 1) return choose(phones[0]);
      setNumbers(phones);
    } catch {
      toast("Could not open your contacts. Type the number instead.", "error");
    }
  }

  async function favourite(method: "POST" | "DELETE", p: Payee) {
    const res = await fetch("/api/favourites", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok) return toast(data?.error ?? "Could not reach the server. Try again.", "error");
    setEditing("");
    toast(method === "POST" ? `Saved ${p.name}` : "Removed from favourites");
    router.refresh();
  }

  async function send(code: string) {
    setBusy(true);
    const res = await fetch("/api/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...to, from: source.id, amount, pin: code }) }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setBusy(false);
    setPin("");
    if (!res?.ok) return toast(data?.error ?? "No answer from the server. Check Activity before trying again.", "error");
    setSent({ id: data.id, status: "pending" });
    setStep("done");
    router.refresh(); // new balances and recents
  }

  // Ask until M-Pesa reports back, for about a minute. Activity shows the outcome after that.
  useEffect(() => {
    if (step !== "done" || sent.status !== "pending") return;
    let tries = 0;
    const timer = setInterval(async () => {
      if (++tries >= 20) clearInterval(timer);
      const res = await fetch(`/api/send?id=${sent.id}`).catch(() => null);
      const data = res?.ok ? await res.json().catch(() => null) : null;
      if (!data) return;
      setSent({ id: sent.id, ...data }); // a pending one can carry a problem too
      if (data.status !== "pending") router.refresh(); // a failed payment was refunded
    }, 3000);
    return () => clearInterval(timer);
  }, [step, sent.id, sent.status, router]);

  const press = (k: string) => {
    if (step !== "pin" || busy) return;
    const next = typeDigit(4)(pin, k);
    setPin(next);
    if (next.length === 4 && next !== pin) send(next);
  };
  useDigits(press);

  if (step === "done") {
    const view = {
      pending: { tone: "wait", icon: "p-spinner-30", lead: "Waiting ", strong: "for M-Pesa", sub: `KES ${kes(amount)} to ${who} from ${source.name}. ${sent.problem ?? ""} Check Activity before paying again.` },
      completed: { tone: "ok", icon: "p-check-30", lead: byPhone(to.mode) ? "Sent " : "Paid ", strong: `KES ${kes(amount)}`, sub: `to ${who} · from ${source.name}` },
      failed: { tone: "fail", icon: "p-x-28", lead: "Payment ", strong: "failed", sub: `${sent.problem ?? "M-Pesa could not complete it."} KES ${kes(amount)} is back in your wallet.` },
    } as const;
    return (
      <StatusScreen {...view[sent.status]} iconSize={30}>
        <Receipt rows={[["To", detail], ...(to.account ? ([["Account", to.account]] as [string, string][]) : []), ["From", source.name], ...(sent.reference ? ([["M-Pesa code", sent.reference]] as [string, string][]) : []), ["Amount", `KES ${kes(amount)}`, true]]} />
        <Spacer />
        <BottomBar>
          <CtaButton href="/home">Done</CtaButton>
        </BottomBar>
      </StatusScreen>
    );
  }

  const typed = parsePayee(mode, query, account, "");
  const q = query.trim().toLowerCase();
  const digitsOf = q.replace(/\s/g, "").replace(/^0/, "");
  const match = (r: Payee) => r.mode === mode && (r.name.toLowerCase().includes(q) || (/^\+?\d+$/.test(digitsOf) && r.number.includes(digitsOf)));
  const saved = new Map(favourites.map((f) => [keyOf(f), f]));
  const starred = favourites.filter(match);
  const matches = frequent.filter((r) => match(r) && !saved.has(keyOf(r))).slice(0, 8);
  // A typed number that is not already listed below gets its own row.
  const fresh = typeof typed !== "string" && ![...starred, ...matches].some((r) => keyOf(r) === keyOf(typed)) ? (saved.get(keyOf(typed)) ?? typed) : null;
  const row = (p: Payee) => {
    const key = keyOf(p);
    const fav = saved.get(key);
    const name = fav?.name ?? p.name;
    const lines = [name && payeeDetail(p), p.account && `Acc ${p.account}`].filter(Boolean).join(" · ");
    return (
      <div key={key} className="py-[9px]">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => choose(fav ?? p)} className="min-w-0 flex-1 text-left">
            <span className="block truncate text-[15px]/[19px] font-semibold">{name || payeeDetail(p)}</span>
            {lines && <span className="block text-[12px]/[15px] text-muted">{lines}</span>}
          </button>
          <button
            type="button"
            aria-expanded={editing === key}
            onClick={() => {
              setEditing(editing === key ? "" : key);
              setNickname(name);
            }}
            className="shrink-0 rounded-full bg-fg/8 px-3 py-[7px] text-[12px]/[15px] font-semibold text-mint"
          >
            {fav ? "Edit" : "Save"}
          </button>
        </div>
        {editing === key && (
          <form
            className="mt-2 flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              favourite("POST", { ...p, name: nickname.trim() });
            }}
          >
            <div className="flex min-w-0 flex-1 rounded-[18px] bg-fg/8 px-4 py-[11px] focus-within:ring-1 focus-within:ring-mint">
              <input autoFocus aria-label="Nickname" placeholder="Nickname" maxLength={40} value={nickname} onChange={(e) => setNickname(e.target.value)} className={field} />
            </div>
            <button type="submit" disabled={!nickname.trim()} className="shrink-0 rounded-full bg-brand px-4 py-[11px] text-[13px]/[16px] font-semibold text-ink disabled:opacity-40">
              Save
            </button>
            {fav && (
              <button type="button" onClick={() => favourite("DELETE", fav)} className="shrink-0 text-[13px]/[16px] font-semibold text-gold">
                Remove
              </button>
            )}
          </form>
        )}
      </div>
    );
  };

  return (
    <Screen className="pt-8 pb-7">
      <Header back="/pay" title={COPY[mode].title} />

      {step === "who" && (
        <>
          {/* The Pay page's gradient tiles, four across. */}
          <div className="mt-5 flex gap-2">
            {PAY_MODES.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={m === mode}
                onClick={() => switchMode(m)}
                className={`on-color relative flex h-[108px] min-w-0 flex-1 flex-col items-start justify-between overflow-hidden rounded-[22px] p-3 text-left transition duration-300 motion-reduce:transition-none ${m === mode ? "ring-2 ring-fg ring-offset-2 ring-offset-bg" : "opacity-75"}`}
                style={{ background: `linear-gradient(118.15deg, ${TILE[m].grad[0]} 14.286%, ${TILE[m].grad[1]} 85.714%)` }}
              >
                <Svg name="p-sheen-tile" className="absolute top-[-50px] left-[20px] size-[100px]" />
                <span className="relative flex size-9 items-center justify-center rounded-full bg-fg/20">
                  {/* icon-wallet is drawn grey; the others are already white. */}
                  <Svg name={TILE[m].icon} className={`size-[18px] ${m === "pochi" ? "brightness-0 invert" : ""}`} />
                </span>
                <span className="relative text-[13px]/[16px] font-semibold">{COPY[m].tab}</span>
              </button>
            ))}
          </div>
          <div className="mt-5">
            <Title size={34} lh={40}>
              {COPY[mode].ask[0]}
              <br />
              <Bold>{COPY[mode].ask[1]}</Bold>
            </Title>
          </div>
          {/* A form so the keyboard's Go key moves on. */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (typeof typed !== "string") choose(typed);
              else toast(typed, "error");
            }}
          >
            <div className={`mt-[18px] ${fieldBox}`}>
              <Svg name="p-search-20" className="size-5" />
              <input
                aria-label={byPhone(mode) ? "Name or phone number" : `${COPY[mode].tab} number`}
                placeholder={byPhone(mode) ? "Name or phone number" : `${COPY[mode].tab} number`}
                inputMode={byPhone(mode) ? "text" : "numeric"}
                enterKeyHint="go"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className={field}
              />
              {byPhone(mode) && canPick && (
                <button type="button" aria-label="Choose from contacts" onClick={pickContact} className="-m-2 p-2">
                  <Svg name="p-contacts" className="size-[22px]" />
                </button>
              )}
            </div>
            {mode === "paybill" && (
              <div className={`mt-2 ${fieldBox}`}>
                <input aria-label="Account number" placeholder="Account number" enterKeyHint="go" maxLength={13} value={account} onChange={(e) => setAccount(e.target.value)} className={field} />
              </div>
            )}
            <button type="submit" hidden />
          </form>
          {byPhone(mode) && !canPick && <p className="mt-2 text-[12px]/[16px] text-muted">This browser can’t open your contacts. Type the number instead.</p>}

          {fresh && <div className="mt-3">{row(fresh)}</div>}
          {numbers.length > 0 && (
            <>
              <p className={`${label} mt-5`}>Which number?</p>
              {numbers.map(row)}
            </>
          )}

          {starred.length > 0 && <p className={`${label} mt-5`}>Favourites</p>}
          {starred.map(row)}
          {matches.length > 0 && <p className={`${label} mt-5`}>Frequent</p>}
          {matches.map(row)}
        </>
      )}

      {step === "amount" && (
        <>
          <div className="mt-[14px] flex items-center gap-3 rounded-3xl bg-fg/7 pr-4 pl-3">
            <div className="min-w-0 flex-1 py-[11px] pl-2">
              <p className="truncate text-[15px]/[19px] font-semibold">{who}</p>
              <p className="text-[12px]/[15px] text-muted">{sub}</p>
            </div>
            <button type="button" onClick={() => setStep("who")} className="text-[13px]/[16px] font-semibold text-mint">
              Change
            </button>
          </div>
          <label className="mt-6 flex flex-col items-center gap-2">
            <span className="text-[13px]/[16px] text-muted">Amount (KES)</span>
            <input autoFocus inputMode="numeric" autoComplete="off" placeholder="0" value={digits ? kes(amount) : ""} onChange={(e) => setDigits(e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 6))} className="w-full bg-transparent text-center text-[52px]/[58px] font-bold tracking-[-0.04em] text-fg caret-mint outline-none placeholder:text-faint" />
          </label>
          <div className="mt-6">
            <Select
              label="Pay from"
              option={source}
              options={options}
              open={open}
              onToggle={() => setOpen(!open)}
              onPick={(id) => {
                setFrom(id);
                setOpen(false);
              }}
            />
          </div>
          {amount > source.balance && <p role="alert" className="mt-2 text-[12px]/[15px] text-gold">More than the KES {kes(source.balance)} in {source.name}</p>}
          {byPhone(to.mode) && amount > 0 && amount < 10 && <p role="alert" className="mt-2 text-[12px]/[15px] text-gold">M-Pesa sends KES 10 or more</p>}
          <Spacer />
          <BottomBar>
            <CtaButton disabled={!amount || (byPhone(to.mode) && amount < 10) || amount > source.balance || amount > 250_000} onClick={() => setStep("review")}>
              Review
            </CtaButton>
          </BottomBar>
        </>
      )}

      {step === "review" && (
        <>
          {/* A spacer above and below puts the summary in the middle. */}
          <Spacer />
          <div>
            <AmountBlock label={byPhone(to.mode) ? "You are sending" : "You are paying"} value={kes(amount)} />
          </div>
          <Receipt rows={[["To", who], ...(to.name ? ([["Number", detail]] as [string, string][]) : []), ...(to.account ? ([["Account", to.account]] as [string, string][]) : []), ["From", source.name], ["Left after", `KES ${kes(source.balance - amount)}`, true]]} />
          <button type="button" onClick={() => setStep("amount")} className="mt-4 text-[14px]/[18px] font-semibold text-mint">
            Edit
          </button>
          <Spacer />
          <BottomBar>
            <CtaButton onClick={() => setStep("pin")}>Confirm and pay</CtaButton>
          </BottomBar>
        </>
      )}

      {step === "pin" && (
        <>
          <PinConfirm
            amount={kes(amount)}
            to={who}
            rows={[
              ["From", source.name],
              ...(to.account ? ([["Account", to.account]] as [string, string][]) : []),
              ["Left after", `KES ${kes(source.balance - amount)}`],
            ]}
            pin={pin}
            busy={busy}
            onKey={press}
            onBack={() => setStep("review")}
          />
        </>
      )}
    </Screen>
  );
}
