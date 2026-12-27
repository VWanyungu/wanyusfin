import { Header } from "@/components/cards";
import { ChangePinForm } from "@/components/settings-controls";
import { Screen } from "@/components/ui";

export default function ChangePin() {
  return (
    <Screen>
      <Header back="/settings/security" title="Change PIN" />
      <ChangePinForm />
    </Screen>
  );
}
