"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "./toast";
import { Svg } from "./ui";

export function UndoSplit({ id, hoursLeft }: { id: number; hoursLeft: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function undo() {
    if (!confirm("Undo this split? The money goes back to Unallocated.")) return;
    setBusy(true);
    const res = await fetch("/api/split/undo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) }).catch(() => null);
    if (res?.ok) {
      toast("Split undone");
      router.refresh();
    } else toast((await res?.json().catch(() => null))?.error ?? "Something went wrong. Try again.", "error");
    setBusy(false);
  }

  return (
    <div className="flex gap-[10px]">
      <button type="button" disabled={busy} onClick={undo} className="flex min-w-px flex-1 items-center justify-center gap-2 rounded-[20px] bg-fg/10 py-3">
        <Svg name="icon-undo-16b" className="size-4" />
        <span className="text-[14px]/[18px] font-semibold">Undo split</span>
      </button>
      <span className="flex items-center px-[6px] text-[12px]/[15px] font-medium text-gold">{hoursLeft}h left</span>
    </div>
  );
}
