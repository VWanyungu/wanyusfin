"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Toggle } from "./split";
import { toast } from "./toast";

/** Turn one kind of alert on or off. */
export function PrefToggle({ kind, label, on }: { kind: "money" | "split" | "bill"; label: string; on: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function flip() {
    setBusy(true);
    const res = await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, on: !on }) }).catch(() => null);
    if (res?.ok) router.refresh();
    else toast((await res?.json().catch(() => null))?.error ?? "Something went wrong. Try again.", "error");
    setBusy(false);
  }

  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={busy} onClick={flip}>
      <Toggle on={on} />
    </button>
  );
}
