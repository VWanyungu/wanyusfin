import Link from "next/link";
import { redirect } from "next/navigation";
import { Header } from "@/components/cards";
import { Screen, Svg } from "@/components/ui";
import { currentUid } from "@/lib/cards";
import { listNotifications } from "@/lib/notifications";

const TINTS = { money: "bg-[#5fd0a02e]", split: "bg-[#5fd0a02e]", failed: "bg-[#f871712e]", bill: "bg-[#fbbf242e]" };

/** 07a Notification center. */
export default async function Notifications() {
  const uid = await currentUid();
  if (!uid) redirect("/login");
  const list = await listNotifications(uid);

  return (
    <Screen>
      <Header back="/home" title="Notifications" />
      {list.length === 0 && <p className="mt-6 text-center text-[14px]/[20px] text-muted">Nothing to tell you yet.</p>}
      <div className="mt-[14px] flex w-full flex-col gap-2">
        {list.map((n) => (
          <Link key={n.id} href={n.href} className="flex w-full items-start gap-3 rounded-[20px] bg-fg/6 p-[10px]">
            <span className={`flex size-[42px] shrink-0 items-center justify-center rounded-[21px] ${TINTS[n.icon]}`}>
              <Svg name={`n-${n.icon}`} className="size-[19.32px]" />
            </span>
            <div className="flex min-w-px flex-1 flex-col gap-[3px]">
              <p className="text-[14px]/[18px] font-semibold">{n.title}</p>
              <p className="text-[12px]/[17px] text-sage">{n.body}</p>
              {n.warn && <p className="text-[12px]/[17px] text-gold">{n.warn}</p>}
            </div>
          </Link>
        ))}
      </div>
    </Screen>
  );
}
