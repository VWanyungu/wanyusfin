"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Choice } from "./cards";
import { Bold, CtaButton, Title, BottomBar } from "./ui";
import { toast } from "./toast";

type Dest = { id: string; icon: string; name: string; balance: number };
const kes = (n: number) => n.toLocaleString("en-KE");

/** Pick where an archived card's balance goes, then archive it. */
export function ArchiveForm({ id, name, balance, others }: { id: string; name: string; balance: number; others: Dest[] }) {
  const router = useRouter();
  const [to, setTo] = useState(others[0]?.id ?? "unallocated");
  const [busy, setBusy] = useState(false);
  const dests = [{ id: "unallocated", icon: "icon-unallocated", name: "Unallocated", sub: "Decide later" }, ...others.map((o) => ({ id: o.id, icon: o.icon, name: o.name, sub: `KES ${kes(o.balance)} now · KES ${kes(o.balance + balance)} after` }))];
  const target = dests.find((d) => d.id === to)!;

  async function archive() {
    setBusy(true);
    const res = await fetch(`/api/cards/${id}/archive`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to }) }).catch(() => null);
    if (!res?.ok) {
      setBusy(false);
      toast((await res?.json().catch(() => null))?.error ?? "Could not reach the server. Try again.", "error");
      return;
    }
    router.push("/wallet");
    router.refresh();
  }

  return (
    <>
      <div className="mt-7 flex flex-col gap-[10px]">
        <p className="text-[14px]/[18px] text-muted">Before you archive</p>
        <Title size={34} lh={40}>
          Where should
          <br />
          the <Bold>KES {kes(balance)}</Bold> go?
        </Title>
        <p className="text-[14px]/[21px] text-muted">Archived cards stop receiving money. Move what is left on {name} to another card first.</p>
      </div>
      <div role="radiogroup" aria-label="Destination" className="mt-6 flex flex-col gap-[10px]">
        {dests.map((d) => (
          <button key={d.id} type="button" role="radio" aria-checked={d.id === to} onClick={() => setTo(d.id)} className="rounded-[22px] text-left">
            <Choice icon={d.icon} name={d.name} sub={d.sub} on={d.id === to} />
          </button>
        ))}
      </div>
      <BottomBar className="gap-3">
        <CtaButton lg disabled={busy} onClick={archive}>
          {busy ? "Archiving…" : `Move to ${target.name} and archive`}
        </CtaButton>
        <Link href={`/wallet/${id}`} className="flex justify-center pt-[10px] text-[15px]/[19px] font-semibold text-muted">
          Cancel
        </Link>
      </BottomBar>
    </>
  );
}
