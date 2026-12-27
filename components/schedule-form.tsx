"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useState, type ComponentProps } from "react";
import { typeDigit, useDigits } from "./auth";
import { PinConfirm } from "./pin-confirm";
import { Header, ICONS, PALETTE } from "./cards";
import { Select, type Option } from "./move";
import { Cap, Seg } from "./pay";
import { toast } from "./toast";
import { BottomBar, CtaButton, Screen, Spacer } from "./ui";
import { byPhone, parsePayee, PAY_MODES, payeeDetail, type Payee } from "@/lib/phone";
import { repeatLabel, rollForward, shortDate, today, tomorrow } from "@/lib/schedule-date";
import type { Schedule } from "@/lib/schedules";

type CardOption = { id: string; name: string; balance: number; icon: number; color: number; locked: boolean };
const MODE_LABELS = ["Send", "Pochi", "Till", "Paybill"];
const REPEAT_LABELS = ["Once", "Weekly", "Monthly", "Custom"];
const UNITS = ["daily", "weekly", "monthly"] as const;
const box = "mt-2 flex rounded-[20px] bg-fg/8 px-[18px] py-[15px] focus-within:ring-1 focus-within:ring-mint";
const field = "min-w-0 flex-1 bg-transparent text-[16px]/[20px] text-fg caret-mint outline-none placeholder:text-fg/40";
const kes = (n: number) => n.toLocaleString("en-KE");

/** Next keeps a left page mounted, hidden. A new key on leaving means the next visit starts from the beginning. */
export function ScheduleForm(props: ComponentProps<typeof Form>) {
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => () => setVisit((v) => v + 1), []);
  return <Form key={`${props.schedule?.id} ${visit}`} {...props} />;
}

/** Create a schedule, or edit `schedule`. Saving asks for the PIN, which authorizes every future run. */
function Form({ cards, unallocated, favourites, schedule: s }: { cards: CardOption[]; unallocated: number; favourites: Payee[]; schedule?: Schedule }) {
  const router = useRouter();
  const options: Option[] = [
    ...cards.map((c) => ({ ...c, grad: PALETTE[c.color], icon: ICONS[c.icon] })),
    { id: "unallocated", name: "Unallocated", balance: unallocated, grad: ["#3f4a45", "#1f2623"] as const, locked: false },
  ].filter((o) => !o.locked);
  const now = today();
  const [mode, setMode] = useState(s?.mode ?? "send");
  const [number, setNumber] = useState(s?.number ?? "");
  const [account, setAccount] = useState(s?.account ?? "");
  const [name, setName] = useState(s?.name ?? "");
  const [digits, setDigits] = useState(s ? String(s.amount) : "");
  const [from, setFrom] = useState(s ? (s.cardId ?? "unallocated") : options[0].id);
  const [open, setOpen] = useState(false);
  const [repeat, setRepeat] = useState(s?.repeat ?? "monthly");
  const [custom, setCustom] = useState(!!s && s.repeat !== "once" && (s.repeat === "daily" || s.every > 1));
  const [every, setEvery] = useState(String(s?.every ?? 2));
  const [date, setDate] = useState((s?.nextDate && rollForward(s.nextDate, s, now)) || tomorrow());
  const [ends, setEnds] = useState(s?.ends && s.ends >= date ? s.ends : "");
  const [remind, setRemind] = useState(s?.remind ?? true);
  const [fallback, setFallback] = useState(s?.fallback ?? false);
  const [pin, setPin] = useState("");
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);

  const source = options.find((o) => o.id === from) ?? options[0];
  const amount = Number(digits);
  const rule = { repeat, every: custom ? Number(every) : 1 };
  const chip = custom ? 3 : ["once", "weekly", "monthly"].indexOf(repeat);

  /** Send a change, then go back to the list. */
  async function save(url: string, method: string, body: object | undefined, done: string) {
    setBusy(true);
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setBusy(false);
    setPin("");
    if (!res?.ok) return toast(data?.error ?? "Could not reach the server. Try again.", "error");
    toast(done);
    router.push("/pay/scheduled");
    router.refresh();
  }

  const press = (k: string) => {
    if (!asking || busy) return;
    const next = typeDigit(4)(pin, k);
    setPin(next);
    if (next.length === 4 && next !== pin) save("/api/schedules", "POST", { id: s?.id, mode, number, account, name, amount, from: source.id, ...rule, date, ends: ends || null, fallback, remind, pin: next }, s ? "Schedule saved" : "Payment scheduled");
  };
  useDigits(press);

  function review() {
    const payee = parsePayee(mode, number, account, name);
    if (typeof payee === "string") return toast(payee, "error");
    if (!amount || amount > 250_000) return toast("Enter an amount from 1 to 250,000", "error");
    if (byPhone(mode) && amount < 10) return toast("M-Pesa sends KES 10 or more", "error");
    if (date < now) return toast("Pick a date from today onwards", "error");
    if (custom && !(rule.every >= 1 && rule.every <= 365)) return toast("Repeat every 1 to 365", "error");
    if (repeat !== "once" && ends && ends < date) return toast("The end date can’t be before the first payment", "error");
    setAsking(true);
  }

  if (asking) {
    return (
      <Screen className="pt-8 pb-7">
        <Header back="/pay/scheduled" title={s ? "Edit schedule" : "New schedule"} />
        <PinConfirm
          amount={kes(amount)}
          to={name || number}
          rows={[
            ["From", source.name],
            ["Repeats", repeat === "once" ? "Once" : repeatLabel(rule)],
            [repeat === "once" ? "On" : "Starts", shortDate(date)],
            ...(repeat !== "once" && ends ? ([["Until", shortDate(ends)]] as [string, string][]) : []),
          ]}
          pin={pin}
          busy={busy}
          onKey={press}
          onBack={() => setAsking(false)}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <Header back="/pay/scheduled" title={s ? "Edit schedule" : "New schedule"} />

      <Cap className="mt-4">Pay to</Cap>
      <Seg className="mt-2" items={MODE_LABELS} on={PAY_MODES.indexOf(mode)} onPick={(i) => setMode(PAY_MODES[i])} />
      {favourites.length > 0 && (
        <div className="mt-2 flex gap-2 overflow-x-auto">
          {favourites.map((f) => (
            <button
              key={`${f.mode} ${f.number} ${f.account}`}
              type="button"
              onClick={() => {
                setMode(f.mode);
                setNumber(f.number);
                setAccount(f.account);
                setName(f.name);
              }}
              className="shrink-0 rounded-[20px] bg-fg/8 px-[14px] py-[9px] text-[13px]/[16px] font-semibold"
              title={payeeDetail(f)}
            >
              {f.name}
            </button>
          ))}
        </div>
      )}
      <div className={box}>
        <input aria-label={byPhone(mode) ? "Phone number" : `${MODE_LABELS[PAY_MODES.indexOf(mode)]} number`} placeholder={byPhone(mode) ? "Phone number" : `${MODE_LABELS[PAY_MODES.indexOf(mode)]} number`} inputMode="tel" value={number} onChange={(e) => setNumber(e.target.value)} className={field} />
      </div>
      {mode === "paybill" && (
        <div className={box}>
          <input aria-label="Account number" placeholder="Account number" maxLength={13} value={account} onChange={(e) => setAccount(e.target.value)} className={field} />
        </div>
      )}
      <div className={box}>
        <input aria-label="Name" placeholder="Name (optional)" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} className={field} />
      </div>
      <div className={box}>
        <span className="mr-2 text-[16px]/[20px] text-sage">KES</span>
        <input aria-label="Amount (KES)" placeholder="Amount" inputMode="numeric" autoComplete="off" value={digits ? kes(amount) : ""} onChange={(e) => setDigits(e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 6))} className={`${field} font-bold`} />
      </div>

      <div className="mt-3">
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

      <Cap className="mt-4">Repeat</Cap>
      <Seg
        className="mt-2"
        items={REPEAT_LABELS}
        on={chip}
        onPick={(i) => {
          setCustom(i === 3);
          if (i < 3) setRepeat((["once", "weekly", "monthly"] as const)[i]);
          else if (repeat === "once") setRepeat("weekly");
        }}
      />
      {custom && (
        <>
          <label className={`${box} items-center gap-3`}>
            <span className="text-[13px]/[16px] text-muted">Every</span>
            <input inputMode="numeric" value={every} onChange={(e) => setEvery(e.target.value.replace(/\D/g, "").slice(0, 3))} className={`${field} text-right font-bold`} />
          </label>
          <Seg className="mt-2" items={["Days", "Weeks", "Months"]} on={UNITS.indexOf(repeat as (typeof UNITS)[number])} onPick={(i) => setRepeat(UNITS[i])} />
        </>
      )}
      <label className={`${box} items-center justify-between gap-3`}>
        <span className="text-[13px]/[16px] text-muted">{repeat === "once" ? "Pay on" : "First payment"}</span>
        <input type="date" min={now} value={date} onChange={(e) => setDate(e.target.value)} className="bg-transparent text-[15px]/[19px] font-semibold text-fg outline-none" />
      </label>
      {date === now && <p className="mt-2 text-[12px]/[15px] text-gold">This pays at the next scheduled run, usually within minutes.</p>}
      {repeat !== "once" && (
        <div className={`${box} items-center justify-between gap-3`}>
          <label htmlFor="ends" className="text-[13px]/[16px] text-muted">
            Ends {!ends && "· never"}
          </label>
          <span className="flex items-center gap-3">
            {ends && (
              <button type="button" onClick={() => setEnds("")} className="text-[13px]/[16px] font-semibold text-mint">
                Never
              </button>
            )}
            <input id="ends" type="date" min={date} value={ends} onChange={(e) => setEnds(e.target.value)} className="bg-transparent text-[15px]/[19px] font-semibold text-fg outline-none" />
          </span>
        </div>
      )}

      {source.id !== "unallocated" && (
        <>
          <Cap className="mt-4">If the card can’t cover it</Cap>
          <Seg className="mt-2" items={["Skip it", "Use Unallocated"]} on={fallback ? 1 : 0} onPick={(i) => setFallback(i === 1)} />
        </>
      )}

      <button type="button" role="switch" aria-checked={remind} onClick={() => setRemind(!remind)} className="mt-3 flex w-full shrink-0 items-center gap-3 rounded-[22px] bg-fg/7 px-4 py-[13px] text-left">
        <span className="flex min-w-px flex-1 flex-col gap-px">
          <span className="text-[14px]/[18px] font-semibold">Remind me a day before</span>
          <span className="text-[12px]/[15px] text-muted">Shows in Notifications, with a warning if the card is short</span>
        </span>
        <span aria-hidden className={`flex h-7 w-12 shrink-0 rounded-full p-[3px] transition-colors ${remind ? "bg-brand" : "bg-fg/18"}`}>
          <span className={`size-[22px] rounded-full bg-[#fff] transition-transform ${remind ? "translate-x-5" : ""}`} />
        </span>
      </button>
      {s?.nextDate && (
        <button type="button" disabled={busy} onClick={() => save(`/api/schedules/${s.id}`, "PATCH", { paused: !s.paused }, s.paused ? "Schedule resumed" : "Schedule paused")} className="mt-4 w-full shrink-0 rounded-[26px] bg-fg/8 py-[15px] text-[14px]/[18px] font-semibold">
          {s.paused ? "Resume schedule" : "Pause schedule"}
        </button>
      )}
      {s && (
        <button type="button" disabled={busy} onClick={() => confirm("Delete this schedule?") && save(`/api/schedules/${s.id}`, "DELETE", undefined, "Schedule deleted")} className="w-full shrink-0 py-3 text-[14px]/[18px] font-semibold text-danger">
          Delete schedule
        </button>
      )}
      <Spacer />
      <BottomBar>
        <CtaButton onClick={review}>{s ? "Save changes" : "Save schedule"}</CtaButton>
      </BottomBar>
    </Screen>
  );
}
