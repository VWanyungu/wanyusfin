import { Header } from "@/components/cards";
import { Cap } from "@/components/pay";
import { Group, SRow } from "@/components/settings";
import { Faq } from "@/components/settings-controls";
import { Screen } from "@/components/ui";

// Answers describe what the app does today; update them with the behaviour.
const FAQ: [string, string][] = [
  ["How does auto-split work?", "Money that arrives under an account name with a split rule is shared across your cards by the rule's percentages. The rest stays in Unallocated, as does money with no matching rule or a paused one."],
  ["How do I move money between cards?", "Open Move money from the menu, pick where it comes from and where it goes, and enter the amount. A locked card cannot be spent from."],
  ["How do scheduled payments work?", "Set one up under Scheduled payments. It is paid on its date from the card you pick. Turn on the reminder to be told a day before."],
  ["What if a payment fails?", "The money goes back to the card it came from, or to Unallocated if that card is gone, and you are notified."],
];

/** 07e Help and support */
export default function Help() {
  return (
    <Screen>
      <Header back="/settings" title="Help" />
      <Faq items={FAQ} />

      <Cap className="mt-[14px]">Contact us</Cap>
      <Group className="mt-2">
        <SRow icon="s-mail" title="Chat, call or email" value="Not available yet" chev={false} />
      </Group>

      <Cap className="mt-[14px]">Legal</Cap>
      <Group className="mt-2">
        <SRow icon="s-doc" title="Terms of service" value="Not published yet" chev={false} />
        <SRow icon="s-privacy" title="Privacy policy" value="Not published yet" chev={false} />
      </Group>
    </Screen>
  );
}
