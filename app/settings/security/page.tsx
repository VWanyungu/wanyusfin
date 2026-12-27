import { Header } from "@/components/cards";
import { Group, SRow } from "@/components/settings";
import { AutoLockRow, SignOutOthers } from "@/components/settings-controls";
import { Screen, Spacer, BottomBar } from "@/components/ui";

/** 07c Security and devices */
export default function Security() {
  return (
    <Screen>
      <Header back="/settings" title="Security" />
      <Group className="mt-[18px]">
        <SRow icon="s-lock" title="Change PIN" href="/settings/security/pin" />
        <SRow icon="s-face" title="Face or fingerprint" value="Not available yet" chev={false} />
        <AutoLockRow />
      </Group>
      <Group className="mt-[10px]">
        <SRow icon="s-bigpay" title="PIN on payments" sub="Asked for every payment" value="Always on" chev={false} />
      </Group>

      <Spacer />
      <BottomBar>
        <SignOutOthers />
      </BottomBar>
    </Screen>
  );
}
