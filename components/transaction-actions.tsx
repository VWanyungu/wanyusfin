"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { CATEGORIES } from "@/lib/statement";
import { Dropdown } from "./dropdown";
import { toast } from "./toast";
import { Svg } from "./ui";

const BTN = "flex min-w-px flex-1 items-center justify-center gap-2 rounded-[26px] bg-fg/8 px-4 py-[15px] text-[14px]/[18px] font-semibold whitespace-nowrap";

async function call(id: number, method: "PATCH" | "POST", body: object) {
  const res = await fetch(`/api/transactions/${id}`, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  if (!res?.ok) toast((await res?.json().catch(() => null))?.error ?? "Could not reach the server. Try again.", "error");
  return !!res?.ok;
}

export function CopyReference({ value }: { value: string }) {
  const copy = () =>
    navigator.clipboard
      ?.writeText(value)
      .then(() => toast("Reference copied"))
      .catch(() => toast("Could not copy. Copy it by hand.", "error"));
  return (
    <button type="button" onClick={copy} aria-label="Copy reference" className="-m-2 p-2">
      <Svg name="a-copy-16" className="size-4" />
    </button>
  );
}

export function CategoryPicker({ id, value }: { id: number; value: string | null }) {
  const router = useRouter();
  const options = [...new Set([...(value ? [value] : []), ...CATEGORIES])].map((c): [string, string] => [c, c]);
  return (
    <Dropdown
      label="Category"
      value={value ?? ""}
      options={value ? options : [["", "Uncategorised"], ...options]}
      className="bg-[#10b9812e] text-pale"
      menuClass="right-0 bottom-full mb-2"
      onPick={async (category) => {
        if (await call(id, "PATCH", { category })) router.refresh();
      }}
    />
  );
}

export function NoteField({ id, note }: { id: number; note: string | null }) {
  const router = useRouter();
  const saved = useRef(note ?? "");
  const save = async (value: string) => {
    if (value.trim() === saved.current) return;
    if (!(await call(id, "PATCH", { note: value }))) return;
    saved.current = value.trim();
    toast("Note saved");
    router.refresh();
  };
  return (
    <label className="mt-2 flex w-full items-center gap-[10px] rounded-[22px] bg-fg/7 px-4 py-[14px] focus-within:ring-1 focus-within:ring-mint">
      <Svg name="a-note-18" className="size-[18px]" />
      <input
        defaultValue={note ?? ""}
        onBlur={(e) => save(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        aria-label="Note"
        placeholder="Add a note"
        maxLength={140}
        enterKeyHint="done"
        className="min-w-0 flex-1 bg-transparent text-[14px]/[18px] outline-none placeholder:text-fg/40"
      />
    </label>
  );
}

/** Receipt, pay again (when the payee is known) and report a problem. */
export function TransactionActions({ id, payAgain }: { id: number; payAgain?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const report = async () => {
    setBusy(true);
    const ok = await call(id, "POST", { message });
    setBusy(false);
    if (!ok) return;
    dialog.current?.close();
    setMessage("");
    toast("Problem report saved");
  };
  return (
    <>
      <div className="flex w-full gap-[10px]">
        <a href={`/api/transactions/${id}`} download className={BTN}>
          <Svg name="a-receipt-18" className="size-[18px]" />
          Receipt
        </a>
        {payAgain && (
          <Link href={payAgain} className={BTN}>
            <Svg name="a-repeat-18" className="size-[18px]" />
            Pay again
          </Link>
        )}
      </div>
      <button type="button" onClick={() => dialog.current?.showModal()} className="mt-[10px] self-center text-[13px]/[16px] font-semibold text-danger">
        Report a problem
      </button>
      <dialog ref={dialog} aria-label="Report a problem" className="m-auto w-[min(342px,calc(100%-48px))] rounded-3xl bg-surface p-5 text-fg backdrop:bg-black/60">
        <p className="text-[17px]/[21px] font-semibold">Report a problem</p>
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} aria-label="What went wrong?" placeholder="What went wrong?" maxLength={500} rows={4} className="mt-3 w-full resize-none rounded-[18px] bg-fg/8 px-4 py-3 text-[14px]/[18px] outline-mint placeholder:text-fg/40" />
        <div className="mt-3 flex gap-[10px]">
          <button type="button" onClick={() => dialog.current?.close()} className={BTN}>
            Cancel
          </button>
          <button type="button" onClick={report} disabled={busy || !message.trim()} className={`${BTN} !bg-brand text-ink disabled:opacity-50`}>
            Send
          </button>
        </div>
      </dialog>
    </>
  );
}
