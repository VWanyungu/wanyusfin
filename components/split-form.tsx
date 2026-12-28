"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useState, type ComponentProps } from "react";
import { recommend } from "@/lib/allocate";
import { PALETTE } from "./cards";
import { CtaButton, Spacer, Svg, TextLink, Glyphs, BottomBar } from "./ui";
import { toast } from "./toast";

export type Share = { id: string; name: string; color: number; pct: number };

const digits = (s: string, max: number) => Math.min(Number(s.replace(/\D/g, "")), max);
const input = "bg-transparent text-right font-bold text-fg caret-mint outline-none";

type Props = {
  cards: Share[];
  /** The saved rule being changed; none = a new one. */
  id?: number;
  name: string;
  /** Rule editor (/rules) rather than the onboarding step: the account name is editable and the rule can be deleted. */
  editor?: boolean;
};

/** Next keeps a left page mounted, hidden. A new key on leaving means the next visit starts from what is saved. */
export function SplitForm(props: ComponentProps<typeof Form>) {
  const [visit, setVisit] = useState(0);
  // In onboarding the typed split survives a trip to edit or add a card.
  useLayoutEffect(() => (props.editor ? () => setVisit((v) => v + 1) : undefined), [props.editor]);
  return <Form key={`${props.id} ${visit}`} {...props} />;
}

function Form({ cards, id, name: savedName, editor }: Props) {
  const router = useRouter();
  const [name, setName] = useState(savedName);
  // Only the user's edits are state (null = left out), so cards added or renamed elsewhere show up on return.
  const [edits, setEdits] = useState<Record<string, number | null>>({});
  const pctOf = (c: Share) => (c.id in edits ? edits[c.id] : c.pct || null);
  const shares = cards.flatMap((c) => {
    const pct = pctOf(c);
    return pct === null ? [] : [{ ...c, pct }];
  });
  const left = cards.filter((c) => pctOf(c) === null);
  const set = (id: string, pct: number | null) => setEdits((e) => ({ ...e, [id]: pct }));
  const [busy, setBusy] = useState(false);
  const total = shares.reduce((a, c) => a + c.pct, 0);
  const over = total > 100;
  const suggested = recommend(shares.map((c) => c.name));
  const isSuggested = shares.every((c, i) => c.pct === suggested[i]);

  /** Save or delete, then leave. */
  async function send(url: string, method: string, body?: object) {
    setBusy(true);
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) }).catch(() => null);
    if (res?.ok) {
      router.push(editor ? "/rules" : "/home");
      router.refresh();
    } else toast((await res?.json().catch(() => null))?.error ?? "Something went wrong. Try again.", "error");
    setBusy(false);
  }

  function submit() {
    if (busy || over) return;
    if (!name.trim()) return toast("Enter the account name", "error");
    send("/api/split", "POST", { id, name, shares: Object.fromEntries(shares.map((c) => [c.id, c.pct])) });
  }

  return (
    <>
      {editor && (
        <label className="mt-4 flex flex-col gap-2">
          <span className="text-[13px]/[16px] font-medium text-sage">Account name</span>
          <input
            value={name}
            maxLength={20}
            placeholder="e.g. Salary"
            onChange={(e) => setName(e.target.value)}
            className="rounded-[18px] bg-fg/7 px-[18px] py-4 text-[16px]/[20px] font-medium text-fg caret-mint outline-none focus:ring-1 focus:ring-mint"
          />
          <span className="text-[12px]/[17px] text-muted">M-Pesa deposits with this account name are split like this.</span>
        </label>
      )}
      <button
        type="button"
        aria-pressed={isSuggested}
        onClick={() => setEdits((e) => ({ ...e, ...Object.fromEntries(shares.map((c, i) => [c.id, suggested[i]])) }))}
        className={`mt-4 rounded-2xl py-[9px] text-[12px]/[15px] font-semibold ${isSuggested ? "bg-mint text-bg" : "bg-fg/10 text-mint"}`}
      >
        {isSuggested ? "Using recommended split" : "Use recommended split"}
      </button>
      <div className="mt-[10px] flex flex-col gap-[6px]">
        {shares.map((s) => (
          <div key={s.id} className="flex flex-col gap-2 rounded-[20px] bg-fg/7 px-4 pt-[11px] pb-3">
            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full" style={{ background: PALETTE[s.color][0] }} />
              {/* Card links lead back to onboarding, so the rule editor shows plain names. */}
              {editor ? (
                <span className="min-w-px flex-1 truncate text-[14px]/[18px] font-semibold text-fg">{s.name}</span>
              ) : (
                <Link href={`/wallet/${s.id}/edit?from=split`} aria-label={`Edit ${s.name}`} className="flex min-w-px flex-1 items-center gap-1 text-[14px]/[18px] font-semibold text-fg">
                  <span className="truncate">{s.name}</span>
                  <Svg name="icon-chevron-right" className="size-3.5 shrink-0" />
                </Link>
              )}
              <label className="flex items-center rounded-xl bg-fg/10 px-[10px] py-1 text-[13px]/[16px] font-bold text-fg focus-within:ring-1 focus-within:ring-mint">
                <input
                  aria-label={`${s.name} percent`}
                  inputMode="numeric"
                  value={s.pct}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => set(s.id, digits(e.target.value, 100))}
                  className={`${input} w-7`}
                />
                %
              </label>
              <button type="button" aria-label={`Remove ${s.name} from the split`} onClick={() => set(s.id, null)} className="-mr-1 size-6 shrink-0 rounded-full text-[16px]/[24px] text-muted">
                ×
              </button>
            </div>
            <div className="h-[6px] overflow-hidden rounded-[3px] bg-fg/8">
              <div className="h-[6px] rounded-[3px]" style={{ width: `${s.pct}%`, background: PALETTE[s.color][0] }} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {left.map((c) => (
          <button key={c.id} type="button" onClick={() => set(c.id, 0)} className="rounded-2xl bg-fg/7 px-3 py-[6px] text-[12px]/[15px] font-semibold text-sage">
            + {c.name}
          </button>
        ))}
        {!editor && (
          <Link href="/wallet/new?from=split" className="rounded-2xl border border-dashed border-fg/18 px-3 py-[5px] text-[12px]/[15px] font-semibold text-mint">
            + New card
          </Link>
        )}
      </div>
      <div role="status" className={`mt-[10px] flex items-center justify-center gap-[6px] rounded-2xl py-[9px] ${over ? "bg-[#f8717124]" : "bg-[#10b98124]"}`}>
        {total === 100 && <Svg name="check-14-total" className="size-[14px]" />}
        <span className={`text-[12px]/[15px] font-semibold ${over ? "text-danger" : "text-mint"}`}>
          <Glyphs>{over ? `${total}% — ${total - 100}% too much` : total === 100 ? "100% allocated" : `${total}% allocated · ${100 - total}% stays Unallocated`}</Glyphs>
        </span>
      </div>
      <Spacer />
      <BottomBar>
        <CtaButton disabled={busy || over} onClick={submit}>
          {editor ? "Save rule" : "Finish setup"}
        </CtaButton>
        {!editor && <TextLink href="/home">Skip for now</TextLink>}
        {editor && id !== undefined && (
          <button type="button" disabled={busy} onClick={() => confirm("Delete this split rule?") && send(`/api/split/${id}`, "DELETE")} className="w-full py-3 text-[14px]/[18px] font-semibold text-danger">
            Delete rule
          </button>
        )}
      </BottomBar>
    </>
  );
}
