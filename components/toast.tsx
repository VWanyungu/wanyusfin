"use client";

import { useEffect, useState } from "react";

type Toast = { message: string; tone: "ok" | "error" | "info"; ms: number; id: number };

/** Notify the user. A new toast replaces the one showing. */
export function toast(message: string, tone: Toast["tone"] = "ok", ms = tone === "error" ? Math.max(5000, message.length * 70) : 3000) {
  dispatchEvent(new CustomEvent("toast", { detail: { message, tone, ms, id: Date.now() } }));
}

const TONES = { ok: "bg-mint text-bg", error: "bg-[#f87171] text-[#2a0606]", info: "bg-fg text-bg" };

/** Mounted once in the root layout, so a toast survives navigation. */
export function Toaster() {
  const [t, setT] = useState<Toast | null>(null);

  useEffect(() => {
    const show = (e: Event) => setT((e as CustomEvent<Toast>).detail);
    addEventListener("toast", show);
    return () => removeEventListener("toast", show);
  }, []);

  useEffect(() => {
    if (!t) return;
    const timer = setTimeout(() => setT(null), t.ms);
    return () => clearTimeout(timer);
  }, [t]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-[calc(1rem+env(safe-area-inset-top))] z-[60] mx-auto flex w-full max-w-[390px] justify-center px-6">
      {t && (
        <p key={t.id} role={t.tone === "error" ? "alert" : undefined} className={`pointer-events-auto animate-rise rounded-[20px] px-4 py-3 text-center text-[13px]/[18px] font-semibold shadow-[0_12px_32px_#0008] motion-reduce:animate-none ${TONES[t.tone]}`}>
          {t.message}
        </p>
      )}
    </div>
  );
}
