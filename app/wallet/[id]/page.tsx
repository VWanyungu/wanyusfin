import { notFound, redirect } from "next/navigation";
import { Fragment } from "react";
import { Screen } from "@/components/ui";
import { LockButton } from "@/components/card-form";
import { Actions, Day, Header, History, ICONS, PALETTE, Tx, WalletCard } from "@/components/cards";
import { cardDays, kes, time } from "@/lib/activity";
import { currentUid, getCard, isLocked } from "@/lib/cards";

export default async function CardDetail({ params }: { params: Promise<{ id: string }> }) {
  const uid = await currentUid();
  if (!uid) redirect("/login");
  const { id } = await params;
  const card = await getCard(uid, id);
  if (!card || card.status !== "active") notFound();
  const days = await cardDays(uid, id);

  return (
    <Screen className="pt-8 pb-12">
      <Header back="/wallet" title={card.name} more={`/wallet/${id}/archive`} moreIcon="icon-archive-white" moreLabel="Archive card" />
      <div className="mt-6">
        <WalletCard grad={PALETTE[card.color]} name={card.name} icon={ICONS[card.icon]} amount={`KES ${kes(card.balance)}`} />
      </div>
      <div className="mt-6">
        <Actions pay={isLocked(card) ? undefined : `/pay/send?from=${id}`} move={`/wallet/move?to=${id}`} edit={`/wallet/${id}/edit`} lock={<LockButton id={id} card={{ name: card.name, purpose: card.purpose, icon: card.icon, color: card.color, min: card.min, lockOn: card.lockOn, mode: card.mode, payees: card.payees }} />} />
      </div>
      <div className="mt-7">
        <History>
          {days.map((d) => (
            <Fragment key={d.label}>
              <Day>{d.label}</Day>
              {d.rows.map((t) => (
                <Tx key={t.id} kind={t.amount < 0 ? "out" : "in"} name={t.title} sub={[t.method, time(t.created_at)].filter(Boolean).join(" · ")} amount={`${t.amount < 0 ? "-" : "+"}KES ${kes(Math.abs(t.amount))}`} />
              ))}
            </Fragment>
          ))}
          {!days.length && <p className="pt-3 text-[14px]/[18px] text-muted">No activity yet.</p>}
        </History>
      </div>
    </Screen>
  );
}
