"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Toggle } from "./split";
import { toast } from "./toast";

/** Pause or resume a split rule. */
export function RuleToggle({ id, name, paused }: { id: number; name: string; paused: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function flip() {
    setBusy(true);
    const res = await fetch(`/api/split/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ paused: !paused }) }).catch(() => null);
    if (res?.ok) router.refresh();
    else toast((await res?.json().catch(() => null))?.error ?? "Something went wrong. Try again.", "error");
    setBusy(false);
  }

  return (
    <button type="button" role="switch" aria-checked={!paused} aria-label={`${name} rule active`} disabled={busy} onClick={flip}>
      <Toggle on={!paused} />
    </button>
  );
}
