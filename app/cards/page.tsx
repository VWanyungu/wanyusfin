import { redirect } from "next/navigation";
import { StarterPicker } from "@/components/starter-cards";
import { Bold, Body, Screen, StepHeader, Title } from "@/components/ui";
import { currentUid, listCards } from "@/lib/cards";

/** 01i Starter cards */
export default async function StarterCards() {
  const uid = await currentUid();
  if (!uid) redirect("/login");
  const existing = (await listCards(uid)).filter((c) => c.status === "active").map((c) => ({ name: c.name, color: c.color }));
  return (
    <Screen>
      <StepHeader back="/kyc" done={5} skip="/split" />
      <div className="mt-[18px]">
        <Title size={34} lh={40}>
          Pick your
          <br />
          <Bold>starter cards</Bold>
        </Title>
      </div>
      <Body className="mt-2">Cards hold your money.</Body>
      <StarterPicker existing={existing} />
    </Screen>
  );
}
