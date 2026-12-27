import { Screen } from "@/components/ui";
import { Header } from "@/components/cards";
import { CardEditor } from "@/components/card-form";

export default function NewCard() {
  return (
    <Screen className="pt-8 pb-10">
      <Header back="/wallet" title="New card" />
      <CardEditor
        initial={{ name: "", purpose: "", icon: 0, color: 0, lockOn: false, mode: 0, payees: [] }}
        balance="KES 0"
        cta="Create card"
      />
    </Screen>
  );
}
