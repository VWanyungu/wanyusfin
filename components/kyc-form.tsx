"use client";

import { useRouter } from "next/navigation";
import { useState, type InputHTMLAttributes } from "react";
import { CtaButton, Note, Spacer, BottomBar } from "./ui";
import { toast } from "./toast";

export type Kyc = { name: string; idNumber: string; dob: string; kraPin: string };

const Input = ({ label, ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement>) => (
  <label className="group flex flex-col gap-[3px] rounded-[20px] bg-fg/8 py-[11px] pr-4 pl-[18px] focus-within:ring-1 focus-within:ring-mint">
    <span className="text-[12px]/[15px] font-semibold text-muted group-focus-within:text-mint">{label}</span>
    <input {...props} className="w-full bg-transparent text-[18px]/[23px] font-medium tracking-[0.01em] text-fg caret-mint outline-none placeholder:text-faint" />
  </label>
);

export function KycForm({ initial, next = "/cards" }: { initial: Kyc; next?: string }) {
  const router = useRouter();
  const [d, setD] = useState(initial);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof Kyc) => (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value });
  const ready = d.name.trim() && d.idNumber && d.dob;

  async function submit() {
    if (!ready || busy) return;
    setBusy(true);
    const res = await fetch("/api/kyc", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) }).catch(() => null);
    if (res?.ok) router.push(next);
    else toast((await res?.json().catch(() => null))?.error ?? "Something went wrong. Try again.", "error");
    setBusy(false);
  }

  return (
    <>
      <form
        id="kyc"
        className="mt-[18px] flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Input label="Full name" autoComplete="name" maxLength={60} value={d.name} onChange={set("name")} />
        <Input label="ID number" inputMode="numeric" maxLength={9} value={d.idNumber} onChange={set("idNumber")} />
        <Input label="Date of birth" type="date" autoComplete="bday" min="1900-01-01" value={d.dob} onChange={set("dob")} />
        <Input label="KRA PIN (optional)" autoCapitalize="characters" maxLength={11} placeholder="A123456789Z" value={d.kraPin} onChange={set("kraPin")} />
        {/* Lets Enter submit: the visible button sits outside the form. */}
        <button type="submit" hidden />
      </form>
      <div className="mt-[14px]">
        <Note>Your details are saved to your account and never shared.</Note>
      </div>
      <Spacer />
      <BottomBar>
        <CtaButton disabled={!ready || busy} onClick={submit}>
        {next === "/cards" ? "Continue" : "Save"}
      </CtaButton>
      </BottomBar>
    </>
  );
}
