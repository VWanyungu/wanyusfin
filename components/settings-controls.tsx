"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useLogout } from "./menu";
import { disable, EnrollPin, passkeyId, useBiometricsAvailable, useStoredPasskey } from "./passkey";
import { SRow } from "./settings";
import { Toggle } from "./split";
import { toast } from "./toast";
import { Svg } from "./ui";

async function call(method: string, url: string, body?: object) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) }).catch(() => null);
  if (res?.ok) return true;
  toast((await res?.json().catch(() => null))?.error ?? "Something went wrong. Try again.", "error");
  return false;
}

// Preferences that belong to this device, kept in localStorage.
const changed = "wf-pref";
const subscribe = (f: () => void) => {
  addEventListener(changed, f);
  return () => removeEventListener(changed, f);
};
const usePref = (key: string) => useSyncExternalStore(subscribe, () => localStorage.getItem(key), () => null);
function setPref(key: string, value: string) {
  localStorage.setItem(key, value);
  dispatchEvent(new Event(changed));
}

const select = "rounded-[12px] bg-fg/8 px-2 py-1 text-[13px]/[16px] font-medium text-sage outline-none focus-visible:ring-1 focus-visible:ring-mint";

export function BiometricRow() {
  const available = useBiometricsAvailable();
  const on = !!useStoredPasskey();
  const [asking, setAsking] = useState(false);
  return (
    <>
      <SRow
        icon="s-face"
        title="Face or fingerprint"
        sub={available === false ? "Not available on this device" : "To open the app"}
        chev={false}
        control={
          <button type="button" role="switch" aria-checked={on} aria-label="Face or fingerprint" disabled={!on && !available} onClick={() => (on ? disable() : setAsking(!asking))} className="disabled:opacity-40">
            <Toggle on={on} />
          </button>
        }
      />
      {asking && !on && (
        <div className="pb-3">
          <EnrollPin onDone={() => setAsking(false)} onCancel={() => setAsking(false)} />
        </div>
      )}
    </>
  );
}

export function AutoLockRow() {
  const minutes = usePref("wf_autolock") ?? "0";
  return (
    <SRow
      icon="s-timer"
      title="Auto-lock"
      sub="On this device"
      chev={false}
      control={
        <select aria-label="Auto-lock" value={minutes} onChange={(e) => setPref("wf_autolock", e.target.value)} className={select}>
          <option value="0">Off</option>
          <option value="1">1 minute</option>
          <option value="5">5 minutes</option>
          <option value="15">15 minutes</option>
        </select>
      }
    />
  );
}

/** Log out after the chosen idle time, including time the app was closed. */
export function useAutoLock(signedIn: boolean) {
  const logout = useLogout();
  useEffect(() => {
    if (!signedIn) return localStorage.removeItem("wf_active"); // the next sign-in starts fresh
    const check = () => {
      const limit = Number(localStorage.getItem("wf_autolock")) * 60_000;
      const last = Number(localStorage.getItem("wf_active"));
      if (limit && last && Date.now() - last > limit) {
        localStorage.removeItem("wf_active");
        logout();
        return false;
      }
      return true;
    };
    const touch = () => {
      if (check()) localStorage.setItem("wf_active", String(Date.now()));
    };
    // Only real input counts: opening the app after the limit must lock, not reset the clock.
    if (check() && !localStorage.getItem("wf_active")) touch();
    const events = ["pointerdown", "keydown", "scroll", "visibilitychange"];
    events.forEach((e) => addEventListener(e, touch, true));
    const timer = setInterval(check, 5_000);
    return () => {
      events.forEach((e) => removeEventListener(e, touch, true));
      clearInterval(timer);
    };
    // logout is a new function on every render; the listeners only need signedIn.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn]);
}

/** True between 22:00 and 06:00 on this device, when the user asked for quiet then. */
export const isQuiet = () => {
  const hour = new Date().getHours();
  return localStorage.getItem("wf_quiet") === "1" && (hour >= 22 || hour < 6);
};

export function QuietRow() {
  const on = usePref("wf_quiet") === "1";
  return (
    <SRow
      icon="s-moon"
      title="Quiet hours"
      sub="No pop-ups 22:00 – 06:00"
      chev={false}
      control={
        <button type="button" role="switch" aria-checked={on} aria-label="Quiet hours" onClick={() => setPref("wf_quiet", on ? "0" : "1")}>
          <Toggle on={on} />
        </button>
      }
    />
  );
}

export function DefaultCardRow({ cards, value }: { cards: { id: string; name: string }[]; value: string }) {
  const router = useRouter();
  async function pick(id: string) {
    if (await call("PATCH", "/api/me", { defaultCard: id || null })) router.refresh();
  }
  return (
    <SRow
      icon="s-card"
      title="Default card"
      sub="Preselected to send"
      chev={false}
      control={
        <select key={value} aria-label="Default card" defaultValue={value} onChange={(e) => pick(e.target.value)} className={`max-w-[130px] ${select}`}>
          <option value="">None</option>
          {cards.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      }
    />
  );
}

export function SignOutOthers() {
  const [busy, setBusy] = useState(false);
  async function run() {
    setBusy(true);
    if (await call("DELETE", "/api/auth/logout", { keep: passkeyId() })) toast("Signed out of all other devices");
    setBusy(false);
  }
  return (
    <button type="button" disabled={busy} onClick={run} className="flex w-full items-start justify-center rounded-[26px] bg-[#f871711f] py-[15px] text-[14px]/[18px] font-semibold text-danger disabled:opacity-40">
      Sign out of all other devices
    </button>
  );
}

const PIN_FIELDS = [
  ["current", "Current PIN"],
  ["pin", "New PIN"],
  ["again", "Repeat new PIN"],
] as const;

export function ChangePinForm() {
  const router = useRouter();
  const [v, setV] = useState({ current: "", pin: "", again: "" });
  const [busy, setBusy] = useState(false);
  const ready = PIN_FIELDS.every(([k]) => v[k].length === 4);

  async function submit() {
    if (!ready || busy) return;
    if (v.pin !== v.again) return toast("The new PINs do not match", "error");
    setBusy(true);
    if (await call("POST", "/api/auth/pin/change", { current: v.current, pin: v.pin, keep: passkeyId() })) {
      toast("PIN changed");
      setV({ current: "", pin: "", again: "" });
      router.push("/settings/security");
    }
    setBusy(false);
  }

  return (
    <form
      className="mt-[18px] flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      {PIN_FIELDS.map(([key, label]) => (
        <label key={key} className="flex flex-col gap-[3px] rounded-[20px] bg-fg/8 py-[11px] pr-4 pl-[18px] focus-within:ring-1 focus-within:ring-mint">
          <span className="text-[12px]/[15px] font-semibold text-muted">{label}</span>
          <input
            type="password"
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            value={v[key]}
            onChange={(e) => setV({ ...v, [key]: e.target.value.replace(/\D/g, "") })}
            className="w-full bg-transparent text-[18px]/[23px] tracking-[0.3em] text-fg caret-mint outline-none"
          />
        </label>
      ))}
      <button type="submit" disabled={!ready || busy} className="mt-3 w-full rounded-[26px] bg-brand py-[15px] text-[14px]/[18px] font-semibold text-ink disabled:opacity-40">
        Change PIN
      </button>
    </form>
  );
}

/** Search box over the common questions. */
export function Faq({ items }: { items: [string, string][] }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const found = items.filter(([question, answer]) => `${question} ${answer}`.toLowerCase().includes(q));
  return (
    <>
      <div className="mt-[18px] flex w-full items-center gap-[10px] rounded-[22px] bg-fg/8 px-[18px] py-4 focus-within:ring-1 focus-within:ring-mint">
        <Svg name="p-search-20" className="size-5" />
        <input type="search" aria-label="Search help articles" placeholder="Search help articles" value={query} onChange={(e) => setQuery(e.target.value)} className="min-w-0 flex-1 bg-transparent text-[15px]/[19px] text-fg outline-none placeholder:text-fg/40" />
      </div>
      <p className="mt-4 text-[13px]/[16px] font-semibold text-muted">Popular questions</p>
      <div className="mt-2 flex w-full flex-col rounded-[26px] bg-fg/7 px-4 py-1">
        {found.map(([question, answer]) => (
          <details key={question} className="group py-[13px]">
            <summary className="flex cursor-pointer list-none items-center gap-[10px] [&::-webkit-details-marker]:hidden">
              <span className="min-w-px flex-1 text-[14px]/[18px] font-medium">{question}</span>
              <Svg name="s-chev-18" className="size-[18px] transition-transform group-open:rotate-90" />
            </summary>
            <p className="mt-2 text-[13px]/[18px] text-sage">{answer}</p>
          </details>
        ))}
        {!found.length && <p className="py-[13px] text-[14px]/[18px] text-muted">No answer matches that.</p>}
      </div>
    </>
  );
}
