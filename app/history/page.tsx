import Link from "next/link";
import { redirect } from "next/navigation";
import { Header, PALETTE } from "@/components/cards";
import { UndoSplit } from "@/components/undo-split";
import { Body, Glyphs, Screen } from "@/components/ui";
import { dayLabel, kes, time, TZ } from "@/lib/activity";
import { currentUid, listCards } from "@/lib/cards";
import { q } from "@/lib/db";

type Split = { id: number; name: string; amount: number; moves: Record<string, number> | null; undone_at: Date | null; created_at: Date };

const month = (d: Date) => d.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: TZ });

/** Past splits, newest first: ?rule= filters by account name. */
export default async function SplitHistory({ searchParams }: { searchParams: Promise<{ rule?: string }> }) {
  const uid = await currentUid();
  if (!uid) redirect("/login");
  const [{ rule = "" }, splits, cards] = await Promise.all([
    searchParams,
    // shortcut: every split the user ever made; page it once that is more than a screen or two of scrolling
    q<Split>(
      `SELECT id::int, regexp_replace(title, ' split$', '') AS name, amount, card_moves AS moves, undone_at, created_at
       FROM transactions WHERE user_id = $1 AND kind = 'split' ORDER BY created_at DESC, id DESC`,
      [uid],
    ),
    listCards(uid), // archived ones too, so old splits still show their cards
  ]);

  const now = new Date();
  const thisMonth = splits.filter((s) => !s.undone_at && month(s.created_at) === month(now));
  const names = [...new Set(splits.map((s) => s.name))];
  const shown = rule ? splits.filter((s) => s.name === rule) : splits;

  return (
    <Screen className="pt-8 pb-10">
      <Header back="/home" title="Split history" />

      <div className="mt-6 flex items-center justify-between rounded-[28px] bg-fg/7 px-[22px] py-5">
        <div className="flex flex-col gap-1">
          <p className="text-[13px]/[16px] text-muted">Split in {now.toLocaleDateString("en-GB", { month: "long", timeZone: TZ })}</p>
          <p className="text-[28px]/[35px] font-bold tracking-[-0.03em]">KES {kes(thisMonth.reduce((a, s) => a + s.amount, 0))}</p>
        </div>
        <p className="text-[14px]/[18px] font-semibold">
          {thisMonth.length} {thisMonth.length === 1 ? "split" : "splits"}
        </p>
      </div>

      {names.length > 1 && (
        <div className="mt-4 flex gap-2 overflow-x-auto">
          {["", ...names].map((n) => (
            <Link
              key={n}
              href={n ? `/history?rule=${encodeURIComponent(n)}` : "/history"}
              replace
              aria-current={n === rule ? "page" : undefined}
              className={`shrink-0 rounded-[20px] px-4 py-[9px] text-[13px]/[16px] font-semibold ${n === rule ? "bg-fg text-bg" : "bg-fg/8"}`}
            >
              {n || "All"}
            </Link>
          ))}
        </div>
      )}

      <div className="mt-2 flex flex-col gap-3">
        {shown.map((s, i) => {
          const parts = cards.flatMap((c) => (s.moves?.[c.id] ? [{ ...c, amount: s.moves[c.id] }] : []));
          const hoursLeft = Math.ceil((s.created_at.getTime() + 864e5 - now.getTime()) / 36e5);
          return (
            <div key={s.id} className="contents">
              {(i === 0 || month(s.created_at) !== month(shown[i - 1].created_at)) && <p className="pt-[10px] text-[12px]/[15px] font-semibold text-muted">{month(s.created_at)}</p>}
              <div className="flex flex-col gap-3 rounded-3xl bg-fg/7 px-[18px] py-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-px flex-col gap-[2px]">
                    <p className={`truncate text-[16px]/[20px] font-semibold ${s.undone_at ? "text-sage" : "text-fg"}`}>{s.name}</p>
                    <p className="text-[12px]/[15px] text-muted">
                      <Glyphs>{`${dayLabel(s.created_at)}, ${time(s.created_at)} · M-Pesa`}</Glyphs>
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <p className={`text-[16px]/[20px] font-bold ${s.undone_at ? "text-faint line-through" : ""}`}>KES {kes(s.amount)}</p>
                    <span className={`rounded-[10px] px-[9px] py-[3px] text-[9px]/[11px] font-semibold ${s.undone_at ? "bg-[#f8717124] text-danger" : "bg-[#a7f3d029] text-pale"}`}>{s.undone_at ? "Undone" : "Auto"}</span>
                  </div>
                </div>
                {parts.length > 0 && (
                  <>
                    <div className={`flex h-[6px] gap-[2px] overflow-hidden rounded-full ${s.undone_at ? "opacity-40" : ""}`}>
                      {parts.map((p) => (
                        <div key={p.id} style={{ flexGrow: p.amount, background: PALETTE[p.color][0] }} />
                      ))}
                    </div>
                    <div className="flex flex-col gap-2">
                      {parts.map((p) => (
                        <div key={p.id} className="flex items-center gap-2">
                          <span className="size-[7px] rounded-full" style={{ background: PALETTE[p.color][0] }} />
                          <span className="min-w-px flex-1 truncate text-[13px]/[16px] font-medium text-mist">{p.name}</span>
                          <span className="text-[13px]/[16px] font-semibold">KES {kes(p.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
                {s.undone_at && <p className="text-[12px]/[15px] text-muted">Returned to Unallocated</p>}
                {!s.undone_at && s.moves && hoursLeft > 0 && <UndoSplit id={s.id} hoursLeft={hoursLeft} />}
              </div>
            </div>
          );
        })}
        {!shown.length && <Body className="pt-4">No splits yet. A deposit that matches one of your split rules shows up here.</Body>}
      </div>
    </Screen>
  );
}
