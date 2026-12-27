"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { COUNTRIES, formatPhone, isWeakPin, normalizePhone } from "@/lib/phone";
import { useLogout } from "./menu";
import { signInWithPasskey, useStoredPasskey } from "./passkey";
import { SRow } from "./settings";
import { Bold, CtaButton, Keypad, Spacer, Svg, Title, Glyphs, BottomBar } from "./ui";
import { toast } from "./toast";

type Reply = { error?: string; phone?: string; devCode?: string };

async function post(url: string, body: object) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { ok: res.ok, data: (await res.json().catch(() => ({}))) as Reply };
}

/** Physical keyboard digits / Backspace -> same handler as the on-screen keypad. Typing inside an <input> is left alone. */
export function useDigits(press: (k: string) => void) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === "Backspace") press("del");
    };
    addEventListener("keydown", h);
    return () => removeEventListener("keydown", h);
  }, [press]);
}

export function PinDots({ n, className = "" }: { n: number; className?: string }) {
  return (
    <div className={`flex justify-center gap-4 ${className}`} aria-label={`${n} of 4 digits entered`}>
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className={`size-[14px] rounded-full ${i < n ? "bg-mint" : "bg-fg/20"}`} />
      ))}
    </div>
  );
}

export const typeDigit = (max: number) => (s: string, k: string) => (k === "del" ? s.slice(0, -1) : /^\d$/.test(k) && s.length < max ? s + k : s);

function PhoneField({ dial, setDial, number, setNumber }: { dial: string; setDial: (d: string) => void; number: string; setNumber: (n: string) => void }) {
  const country = COUNTRIES.find((c) => c.dial === dial)!;
  return (
    <div className="flex gap-[10px]">
      <div className="relative flex items-center gap-[6px] rounded-[20px] bg-fg/7 py-[19px] pr-3 pl-4">
        <span className="text-[16px]/[20px] font-semibold text-fg">
          {country.code} +{country.dial}
        </span>
        <Svg name="chevron-down" className="size-4" />
        <select aria-label="Country code" value={dial} onChange={(e) => setDial(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0">
          {COUNTRIES.map((c) => (
            <option key={c.dial} value={c.dial}>
              {c.code} +{c.dial}
            </option>
          ))}
        </select>
      </div>
      <input
        aria-label="Phone number"
        type="tel"
        inputMode="none"
        autoComplete="tel-national"
        placeholder="712 345 678"
        value={number.replace(/(\d{3})(?=\d)/g, "$1 ")}
        onChange={(e) => setNumber(e.target.value.replace(/\D/g, "").replace(/^0/, "").slice(0, 12))}
        className="min-w-px flex-1 rounded-[20px] bg-fg/7 px-[18px] py-[19px] text-[18px]/[23px] font-medium tracking-[0.04em] text-fg caret-mint outline-none placeholder:text-faint focus:ring-1 focus:ring-mint"
      />
    </div>
  );
}

/** Sign up: phone number -> text a code. */
export function PhoneForm() {
  const router = useRouter();
  const [dial, setDial] = useState("254");
  const [number, setNumber] = useState("");
  const [busy, setBusy] = useState(false);
  const phone = normalizePhone(dial, number);
  const press = (k: string) => setNumber((n) => typeDigit(12)(n, k).replace(/^0/, ""));
  useDigits(press);

  async function submit() {
    if (!phone || busy) return;
    setBusy(true);
    const { ok, data } = await post("/api/auth/otp", { dial, number });
    if (!ok) {
      toast(data.error ?? "Something went wrong. Try again.", "error");
      return setBusy(false);
    }
    sessionStorage.setItem("wf_verify", JSON.stringify({ phone: data.phone, devCode: data.devCode }));
    router.push("/verify");
  }

  return (
    <>
      <form
        className="mt-6"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <PhoneField dial={dial} setDial={setDial} number={number} setNumber={setNumber} />
      </form>
      <Spacer />
      <BottomBar className="gap-3">
        <Keypad onKey={press} />
        <p className="mt-[10px] text-center text-[11px] leading-4 text-faint">By continuing you agree to our Terms and Privacy Policy.</p>
        <CtaButton lg disabled={!phone || busy} onClick={submit}>
        Send code
      </CtaButton>
      </BottomBar>
    </>
  );
}

type Pending = { phone: string; devCode?: string };
const pending = (): Pending | null => JSON.parse(sessionStorage.getItem("wf_verify") ?? "null");

/** Sign up: the 6-digit code. */
export function VerifyForm() {
  const router = useRouter();
  const [info, setInfo] = useState<Pending | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(30);

  useEffect(() => {
    const p = pending();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage only exists after hydration
    if (p) setInfo(p);
    else router.replace("/signup");
  }, [router]);

  useEffect(() => {
    const t = setInterval(() => setWait((w) => Math.max(0, w - 1)), 1000);
    return () => clearInterval(t);
  }, []);

  async function submit(c: string) {
    if (!info || busy) return;
    setBusy(true);
    const { ok, data } = await post("/api/auth/verify", { phone: info.phone, code: c });
    if (!ok) {
      toast(data.error ?? "Something went wrong. Try again.", "error");
      setCode("");
      return setBusy(false);
    }
    router.push("/pin");
  }

  const press = (k: string) => {
    const next = typeDigit(6)(code, k);
    setCode(next);
    if (next.length === 6 && next !== code) submit(next);
  };
  useDigits(press);

  async function resend() {
    if (!info || wait) return;
    setWait(30);
    const { ok, data } = await post("/api/auth/otp", { dial: info.phone.slice(1, 4), number: info.phone.slice(4) });
    if (!ok) return toast(data.error ?? "Could not resend the code", "error");
    const next = { phone: info.phone, devCode: data.devCode };
    sessionStorage.setItem("wf_verify", JSON.stringify(next));
    setInfo(next);
  }

  const box = "flex h-[62px] w-[50px] items-center justify-center rounded-[18px]";
  return (
    <>
      <div className="mt-7 flex flex-col gap-[10px]">
        <p className="text-[14px]/[18px] text-muted">Verify your number</p>
        <Title size={38} lh={44}>
          Enter the
          <br />
          <Bold>6-digit code</Bold>
        </Title>
        <p className="flex gap-[6px] text-[14px]/[18px]">
          <span className="text-muted">Sent to {info ? formatPhone(info.phone) : "…"}</span>
          <button type="button" onClick={() => router.push("/signup")} className="font-semibold text-mint">
            Change
          </button>
        </p>
      </div>
      <div className="mt-7 flex justify-between">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className={`${box} text-[26px] font-medium text-fg ${i === code.length ? "bg-[#10b9812e]" : "bg-fg/7"}`}>
            {code[i]}
          </div>
        ))}
      </div>
      <p className="mt-5 flex gap-[6px] text-[13px]/[16px]">
        <span className="text-muted">Did not get it?</span>
        <button type="button" onClick={resend} disabled={wait > 0} className="font-semibold text-sage disabled:opacity-70">
          {wait ? `Resend code in 0:${String(wait).padStart(2, "0")}` : "Resend code"}
        </button>
      </p>
      {info?.devCode && <p className="mt-2 text-[12px]/[15px] text-faint">Dev code: {info.devCode}</p>}
      <Spacer />
      <BottomBar className="gap-3">
        <Keypad onKey={press} />
        <CtaButton lg disabled={code.length < 6 || busy} onClick={() => submit(code)}>
        Verify
      </CtaButton>
      </BottomBar>
    </>
  );
}

/** Sign up: choose a PIN, then type it again. */
export function PinForm() {
  const router = useRouter();
  const [first, setFirst] = useState("");
  const [pin, setPin] = useState("");

  async function done(p: string) {
    if (!first) {
      if (isWeakPin(p)) return fail("Avoid repeated or sequential digits");
      setFirst(p);
      return setPin("");
    }
    if (p !== first) return fail("PINs did not match. Start again.");
    const { ok, data } = await post("/api/auth/pin", { pin: p });
    if (!ok) return fail(data.error ?? "Something went wrong. Try again.");
    const phone = pending()?.phone;
    if (phone) localStorage.setItem("wf_phone", phone);
    router.push("/biometrics");
  }

  function fail(msg: string) {
    toast(msg, "error");
    setFirst("");
    setPin("");
  }

  const press = (k: string) => {
    const next = typeDigit(4)(pin, k);
    setPin(next);
    if (next.length === 4 && next !== pin) done(next);
  };
  useDigits(press);

  return (
    <>
      <Spacer />
      <div className="flex flex-col gap-[10px]">
        <p className="text-[15px]/[19px] text-muted"><Glyphs>{"Step 3 of 6 · Security"}</Glyphs></p>
        <Title size={40} lh={46}>
          {first ? "Confirm your PIN" : "Create your PIN"}
        </Title>
      </div>
      <PinDots n={pin.length} className="mt-7" />
      <div className="mt-9">
        <Keypad lg onKey={press} />
      </div>
      <p className="mt-5 text-center text-[14px]/[18px] font-semibold text-mint">
        Avoid birthdays and repeated digits
      </p>
    </>
  );
}

/** Log in: phone (remembered on this device) + PIN. */
export function LoginForm({ children }: { children?: ReactNode }) {
  const router = useRouter();
  const [phone, setPhone] = useState<string | null | undefined>(undefined);
  const [dial, setDial] = useState("254");
  const [number, setNumber] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const passkey = useStoredPasskey();

  // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage only exists after hydration
  useEffect(() => setPhone(localStorage.getItem("wf_phone")), []);

  async function submit(p: string) {
    if (!phone || busy) return;
    setBusy(true);
    const { ok, data } = await post("/api/auth/login", { phone, pin: p });
    if (!ok) {
      toast(data.error ?? "Something went wrong. Try again.", "error");
      setPin("");
      return setBusy(false);
    }
    localStorage.setItem("wf_phone", phone);
    router.replace("/home");
  }

  async function biometric() {
    if (busy) return;
    setBusy(true);
    if (await signInWithPasskey()) return router.replace("/home");
    setBusy(false);
  }

  const press = (k: string) => {
    if (phone === undefined) return;
    if (phone === null) return setNumber((n) => typeDigit(12)(n, k).replace(/^0/, ""));
    const next = typeDigit(4)(pin, k);
    setPin(next);
    if (next.length === 4 && next !== pin) submit(next);
  };
  useDigits(press);

  function next() {
    const p = normalizePhone(dial, number);
    if (p) setPhone(p);
  }

  if (phone === undefined) return <Spacer />;

  if (phone === null) {
    return (
      <>
        <Spacer />
        <div className="flex flex-col gap-[10px]">
          <p className="text-[15px]/[19px] text-muted">Welcome back</p>
          <Title size={40} lh={46}>
            Enter your <Bold>number</Bold>
          </Title>
        </div>
        <form
          className="mt-7"
          onSubmit={(e) => {
            e.preventDefault();
            next();
          }}
        >
          <PhoneField dial={dial} setDial={setDial} number={number} setNumber={setNumber} />
        </form>
        <Spacer />
        <BottomBar className="gap-3">
          <Keypad onKey={press} />
          {children}
          <CtaButton lg disabled={!normalizePhone(dial, number)} onClick={next}>
          Continue
        </CtaButton>
        </BottomBar>
      </>
    );
  }

  return (
    <>
      <Spacer />
      <div className="flex flex-col gap-[10px]">
        <p className="text-[15px]/[19px] text-muted">Welcome back</p>
        <Title size={40} lh={46}>
          Enter your <Bold>PIN</Bold>
        </Title>
        <p className="flex gap-[6px] text-[13px]/[16px]">
          <span className="text-muted">{formatPhone(phone)}</span>
          <button
            type="button"
            onClick={() => {
              localStorage.removeItem("wf_phone");
              setPhone(null);
              setPin("");
            }}
            className="font-semibold text-mint"
          >
            Change
          </button>
        </p>
      </div>
      <PinDots n={pin.length} className="mt-7" />
      <div className="mt-9">
        <Keypad lg onKey={press} onBiometric={passkey?.phone === phone ? biometric : undefined} />
      </div>
      <p className="mt-5 text-center text-[14px]/[18px] font-semibold text-mint">Forgot PIN?</p>
      {children}
    </>
  );
}

/** Settings "Log out" row. */
export function LogoutRow() {
  const logout = useLogout();
  return (
    <button type="button" onClick={logout} className="block w-full text-left">
      <SRow icon="s-logout" title="Log out" tone="red" />
    </button>
  );
}
