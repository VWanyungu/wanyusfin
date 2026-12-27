import { PinForm } from "@/components/auth";
import { MenuButton, PIN_GLOWS, Screen } from "@/components/ui";

/** 01d Create PIN */
export default function CreatePin() {
  return (
    <Screen glows={PIN_GLOWS} fade={{ top: 40, h: 220, stop: 90 }} className="pt-8 pb-9">
      <MenuButton back="/verify" />
      <PinForm />
    </Screen>
  );
}
