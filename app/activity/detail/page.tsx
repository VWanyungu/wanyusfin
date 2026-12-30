import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Header, PALETTE } from "@/components/cards";
import { CategoryPicker, CopyReference, NoteField, TransactionActions } from "@/components/transaction-actions";
import { Screen, Spacer, Svg, Money, Glyphs, BottomBar } from "@/components/ui";
import { activityDetail, fullDate, kes, sign, time } from "@/lib/activity";
import { currentUid } from "@/lib/cards";
import { checkPending } from "@/lib/payout";
import { METHODS, PAY_MODES, payeeOf } from "@/lib/phone";

const Row = ({ k, v, sub, lead, trail }: { k: string; v: string; sub?: string; lead?: ReactNode; trail?: ReactNode }) => (
  <div className="flex w-full items-center gap-[10px] py-[10px] whitespace-nowrap">
    <p className="text-[13px]/[16px] text-muted">{k}</p>
    <Spacer />
    {lead}
    <div className="flex flex-col items-end gap-px">
      <p className="text-[14px]/[18px] font-semibold"><Glyphs>{v}</Glyphs></p>
      {sub && <p className="text-[11px]/[14px] text-muted"><Glyphs>{sub}</Glyphs></p>}
    </div>
    {trail}
  </div>
);

/** 05b Transaction detail. The row comes from ?id=. */
export default async function TransactionDetail({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const uid = await currentUid();
  if (!uid) redirect("/login");
  const id = Number((await searchParams).id);
  const t = Number.isSafeInteger(id) ? await activityDetail(uid, id) : null;
  if (!t) notFound();
  // Looking at a stuck payment asks M-Pesa about it; the answer shows on a later visit.
  if (t.status === "pending") await checkPending(t.id).catch((e) => console.error("Status check failed:", e));

  const external = t.kind === "out" || t.kind === "in"; // money moving to or from someone outside your cards
  // The card's balance before this transaction, when the after-balance was recorded.
  const swing = t.card_name && t.balance_after != null && external ? `KES ${kes(t.balance_after - t.amount)} → ${kes(t.balance_after)}` : undefined;
  const grad = PALETTE[t.card_color ?? 0];
  // Pay again only when the send screen can rebuild the payee from this row.
  const mode = PAY_MODES.find((m) => METHODS[m] === t.method);
  const payAgain = t.kind === "out" && mode && payeeOf(mode, t.counterparty_detail, t.account, t.title) ? `/pay/send?mode=${mode}&again=${t.id}` : undefined;

  return (
    <Screen>
      <Header back="/activity" title="Transaction" />
      <div className="mt-3 flex w-full flex-col items-center gap-[6px]">
        <span className="flex size-[60px] items-center justify-center rounded-[30px] bg-[#10b98133] text-[24px]/[30px] font-semibold text-pale">{t.title.charAt(0).toUpperCase()}</span>
        <p className="text-[15px]/[19px] font-semibold"><Glyphs>{t.title}</Glyphs></p>
        <div className="flex items-end gap-[6px] whitespace-nowrap">
          <span className="text-[20px]/[25px] font-medium text-sage"><Money>{sign(t.kind, "−") + "KES"}</Money></span>
          <span className="text-[44px]/[50px] font-bold tracking-[-0.04em]">{kes(Math.abs(t.amount))}</span>
        </div>
        {t.status === "pending" ? (
          <span className="rounded-xl bg-[#fbbf2429] px-3 py-1 text-[12px]/[15px] font-semibold text-gold">Pending</span>
        ) : t.status === "failed" ? (
          <span className="rounded-xl bg-[#f871712e] px-3 py-1 text-[12px]/[15px] font-semibold text-danger">Failed · refunded</span>
        ) : (
          <span className="flex items-center gap-[6px] rounded-xl bg-[#10b9812e] py-1 pr-3 pl-[10px] text-[12px]/[15px] font-semibold text-mint">
            <Svg name="a-check-12" className="size-3" />
            Completed
          </span>
        )}
      </div>

      {t.problem && <p className="mt-4 w-full rounded-[22px] bg-[#f871711f] px-[18px] py-3 text-[13px]/[18px] wrap-break-word"><Glyphs>{t.problem}</Glyphs></p>}

      <div className="mt-4 flex w-full flex-col rounded-[28px] bg-fg/7 px-[18px] py-1">
        {t.card_name && (
          <Row
            k="Card used"
            v={t.card_name}
            sub={swing}
            lead={
              <span className="relative h-[26px] w-10 shrink-0 overflow-hidden rounded-[6px]" style={{ background: `linear-gradient(139.09deg, ${grad[0]} 14.286%, ${grad[1]} 85.714%)` }}>
                <span className="absolute top-[9.88px] left-[4.8px] h-[7.02px] w-[8.8px] rounded-[2px] bg-[#e8c26a]" />
              </span>
            }
          />
        )}
        {external && <Row k="Counterparty" v={t.title} sub={t.counterparty_detail ?? undefined} />}
        {t.account && <Row k="Account" v={t.account} sub={t.account_detail ?? undefined} />}
        {t.reference && <Row k="Reference" v={t.reference} trail={<CopyReference value={t.reference} />} />}
        <Row k="Date" v={fullDate(t.created_at)} sub={t.fee ? `${time(t.created_at)} · Fee KES ${kes(t.fee)}` : time(t.created_at)} />
      </div>

      <div className="relative z-20 mt-[10px] flex w-full items-center gap-[10px] rounded-[22px] bg-fg/7 px-4 py-2">
        <p className="text-[13px]/[16px] text-muted">Category</p>
        <Spacer />
        <CategoryPicker key={t.category} id={t.id} value={t.category} />
      </div>
      <NoteField id={t.id} note={t.note} />

      <Spacer />
      <BottomBar>
        <TransactionActions id={t.id} payAgain={payAgain} />
      </BottomBar>
    </Screen>
  );
}
