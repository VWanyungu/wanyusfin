import Link from "next/link";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { BalanceCard } from "@/components/balance";
import { CardCarousel } from "@/components/card-carousel";
import { PayActions } from "@/components/pay-actions";
import { RecentTransactions } from "@/components/recent-transactions";
import { MenuButton, Screen, Svg } from "@/components/ui";
import { currentUid } from "@/lib/cards";
import { pullSoon } from "@/lib/deposit";
import { homeData } from "@/lib/home";

const GLOWS = [
  { src: "glow-deep-home", left: -100, top: -160, w: 300, h: 240, inset: "-37.5% -30%" },
  { src: "glow-emerald-home", left: 80, top: -140, w: 260, h: 220, inset: "-36.36% -30.77%" },
];

const ACTIONS = [
  { icon: "icon-add-money", label: "Add", href: "/add-money" },
  { icon: "icon-move-money", label: "Move", href: "/wallet/move" },
];

/** 02a Home dashboard */
export default async function HomeDashboard() {
  const uid = await currentUid();
  if (!uid) redirect("/login");
  after(pullSoon); // the live alert announces anything it finds
  const d = await homeData(uid);

  return (
    <Screen flush glows={GLOWS} fade={{ top: 30, h: 200, stop: 90 }} className="pt-8 pb-7">
      {/* Top bar */}
      <div className="flex items-center justify-between gap-3 px-6">
        <div className="min-w-0">
          <p className="text-[13px]/[17px] text-muted">{d.greeting}</p>
          {d.name && <p className="truncate text-[18px]/[23px] font-semibold tracking-[-0.01em]">{d.name}</p>}
        </div>
        <MenuButton />
      </div>

      {/* Balance */}
      <div className="mt-8 px-6">
        <BalanceCard amount={d.kes(d.total)} cents=".00" paybill={process.env.MPESA_PAYBILL ?? ""} />
      </div>

      {d.cards.length > 0 && <CardCarousel cards={d.cards} kes={d.kes} />}

      {/* Quick actions */}
      <div className="mt-7 flex justify-between px-10">
        <PayActions />
        {ACTIONS.map((a) => (
          <Link key={a.label} href={a.href} className="flex flex-col items-center gap-[10px]">
            <div className="flex size-14 items-center justify-center rounded-[28px] bg-fg/8">
              <Svg name={a.icon} className="size-6" />
            </div>
            <p className="text-[12px]/[15px] font-medium whitespace-nowrap text-mist">{a.label}</p>
          </Link>
        ))}
      </div>

      <RecentTransactions items={d.transactions} />

    </Screen>
  );
}
