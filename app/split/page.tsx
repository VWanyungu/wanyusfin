import { redirect } from "next/navigation";
import { SplitForm, type Share } from "@/components/split-form";
import { Bold, Body, CtaButton, Screen, Spacer, StepHeader, Title, BottomBar } from "@/components/ui";
import { recommend } from "@/lib/allocate";
import { currentUid } from "@/lib/cards";
import { q } from "@/lib/db";
import { listRules } from "@/lib/split-rules";

/** 01j First split */
export default async function FirstSplit() {
  const uid = await currentUid();
  if (!uid) redirect("/login");
  const [rows, rules] = await Promise.all([q<Share>(`SELECT id, name, color, 0 AS pct FROM cards WHERE user_id = $1 AND status = 'active' ORDER BY seq`, [uid]), listRules(uid)]);
  // This step sets up the Salary rule; until it is saved, start from the recommended split.
  const rule = rules.find((r) => r.name.toLowerCase() === "salary");
  const suggested = recommend(rows.map((c) => c.name));
  const cards = rows.map((c, i) => ({ ...c, pct: rule ? (rule.shares[c.id] ?? 0) : suggested[i] }));
  return (
    <Screen>
      <StepHeader back="/cards" done={6} skip="/home" />
      <div className="mt-[18px]">
        <Title size={34} lh={40}>
          Set your first
          <br />
          <Bold>split</Bold>
        </Title>
      </div>
      <Body className="mt-2">Deposits to the Salary account name are split like this.</Body>
      {cards.length ? (
        <SplitForm cards={cards} id={rule?.id} name={rule?.name ?? "Salary"} />
      ) : (
        <>
          <Body className="mt-6">You have no cards yet. Pick some first.</Body>
          <Spacer />
          <BottomBar><CtaButton href="/cards">Pick cards</CtaButton></BottomBar>
        </>
      )}
    </Screen>
  );
}
