"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pill } from "./form";
import { CtaButton, Spacer, BottomBar } from "./ui";
import { toast } from "./toast";

const box = "mt-[18px] flex w-full flex-col gap-2 rounded-[20px] bg-fg/8 px-[18px] py-[11px] focus-within:ring-1 focus-within:ring-mint";
const caption = "text-[13px]/[16px] font-medium text-muted";

export function StkForm({ phone: initial, rules }: { phone: string; rules: string[] }) {
  // One pill per split rule, plus a plain top up.
  const accounts = [...rules.filter((n) => n.toLowerCase() !== "top up").map((n) => ({ value: n, label: n })), { value: "Top up", label: "Other" }];
  const router = useRouter();
  const [phone, setPhone] = useState(initial);
  const [amount, setAmount] = useState(5000);
  const [picked, setAccount] = useState("");
  const account = accounts.some((a) => a.value === picked) ? picked : accounts[0].value;
  const [busy, setBusy] = useState(false);

  const fail = (text: string) => {
    setBusy(false);
    toast(text, "error");
  };

  async function send() {
    if (busy || !amount) return;
    setBusy(true);
    toast("Sending…", "info", 30_000);
    const res = await fetch("/api/mpesa/stk", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone, amount, account }) }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok) return fail(data?.error ?? "Something went wrong. Try again.");

    toast("Check your phone and enter your M-Pesa PIN.", "info", 120_000); // replaced by the outcome
    // Daraja rate limits the status query, so poll slowly for about 90 seconds.
    let last = "";
    for (let i = 0; i < 15; i++) {
      await new Promise((r) => setTimeout(r, 6000));
      const s = await fetch(`/api/mpesa/stk?id=${encodeURIComponent(data.id)}`)
        .then((r) => r.json())
        .catch(() => null);
      if (s?.status === "completed") {
        router.push("/home");
        router.refresh();
        toast("Payment received");
        return setBusy(false);
      }
      if (s?.status === "failed") return fail(s.message || "Payment was not completed.");
      last = s?.message || last;
    }
    fail(`No answer from M-Pesa yet. Check your messages before trying again. ${last}`);
  }

  return (
    <>
      <label className={box}>
        <span className={caption}>M-Pesa number</span>
        <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full bg-transparent text-[20px]/[25px] font-medium tracking-[0.02em] text-fg caret-mint outline-none" />
      </label>

      <label className="mt-[18px] flex w-full flex-col items-center gap-3">
        <span className="text-[13px]/[16px] text-muted">Amount (KES)</span>
        <input
          inputMode="numeric"
          value={amount ? amount.toLocaleString("en-KE") : ""}
          placeholder="0"
          onChange={(e) => setAmount(Math.min(Number(e.target.value.replace(/\D/g, "")), 250_000))}
          className="w-full bg-transparent text-center text-[52px]/[58px] font-bold tracking-[-0.04em] text-fg caret-mint outline-none placeholder:text-faint"
        />
      </label>
      <div className="mt-[18px] flex w-full flex-wrap justify-center gap-2">
        {accounts.map((a) => (
          <button key={a.value} type="button" className="flex" aria-pressed={account === a.value} onClick={() => setAccount(a.value)}>
            <Pill on={account === a.value} px="px-[14px]">
              {a.label}
            </Pill>
          </button>
        ))}
      </div>

      <Spacer />
      <BottomBar>
        <CtaButton disabled={busy || !amount} onClick={send}>
        Send STK push
      </CtaButton>
      </BottomBar>
    </>
  );
}
