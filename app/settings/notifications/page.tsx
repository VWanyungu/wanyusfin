import { redirect } from "next/navigation";
import { Header } from "@/components/cards";
import { Cap } from "@/components/pay";
import { PrefToggle } from "@/components/pref-toggle";
import { Group, SRow } from "@/components/settings";
import { QuietRow } from "@/components/settings-controls";
import { Screen } from "@/components/ui";
import { currentUid } from "@/lib/cards";
import { mutedAlerts } from "@/lib/notifications";

/** 07d Notification preferences */
export default async function NotificationPreferences() {
  const uid = await currentUid();
  if (!uid) redirect("/login");
  const off = await mutedAlerts(uid);
  const pref = (kind: "money" | "split" | "bill", label: string) => <PrefToggle kind={kind} label={label} on={!off.includes(kind)} />;

  return (
    <Screen>
      <Header back="/settings" title="Notifications" />
      <Cap className="mt-[18px]">Alert me when</Cap>
      <Group className="mt-2">
        <SRow icon="s-in" title="Money received" sub="Salary, M-Pesa and transfers in" control={pref("money", "Money received")} />
        <SRow icon="s-split" title="Split completed" sub="After each auto-split" control={pref("split", "Split completed")} />
        <SRow icon="s-doc" title="Bill due" sub="1 day before scheduled payments" control={pref("bill", "Bill due")} />
        <SRow icon="s-failed" title="Payment failed" sub="Always on" toggle />
      </Group>

      <Cap className="mt-4">Deliver by</Cap>
      <Group className="mt-2">
        <SRow icon="s-phone2" title="Push" value="Not available yet" chev={false} />
        <SRow icon="s-sms" title="SMS" value="Not available yet" chev={false} />
        <SRow icon="s-mail" title="Email" value="Not available yet" chev={false} />
      </Group>
      <Group className="mt-[10px]">
        <QuietRow />
      </Group>
    </Screen>
  );
}
