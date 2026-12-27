import { redirect } from "next/navigation";
import { Header } from "@/components/cards";
import { StatementForm } from "@/components/statement-form";
import { Bold, Screen, Title } from "@/components/ui";
import { statementPeriods, statementsData } from "@/lib/activity";
import { currentUid } from "@/lib/cards";

/** 05d Statements and export */
export default async function Statements() {
  const uid = await currentUid();
  if (!uid) redirect("/login");
  const { cards, exports } = await statementsData(uid);

  return (
    <Screen>
      <Header back="/activity" title="Statements" />
      <div className="mt-[18px]">
        <Title size={34} lh={40}>
          Export your
          <br />
          <Bold>activity</Bold>
        </Title>
      </div>

      <StatementForm cards={cards.map(({ id, name }) => ({ id, name }))} exports={exports} periods={statementPeriods()} />
    </Screen>
  );
}
