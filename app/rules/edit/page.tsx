import { redirect } from "next/navigation";
import { Header } from "@/components/cards";
import { SplitForm } from "@/components/split-form";
import { Body, Screen } from "@/components/ui";
import { recommend } from "@/lib/allocate";
import { currentUid, listCards } from "@/lib/cards";
import { listRules } from "@/lib/split-rules";

/** New rule, or ?id= to change one. */
export default async function EditRule({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const uid = await currentUid();
  if (!uid) redirect("/login");
  const [{ id }, rules, all] = await Promise.all([searchParams, listRules(uid), listCards(uid)]);
  const rule = rules.find((r) => r.id === Number(id));
  if (id && !rule) redirect("/rules");
  const active = all.filter((c) => c.status === "active");
  const suggested = recommend(active.map((c) => c.name));
  const cards = active.map((c, i) => ({ id: c.id, name: c.name, color: c.color, pct: rule ? (rule.shares[c.id] ?? 0) : suggested[i] }));
  return (
    <Screen className="pt-8 pb-10">
      <Header back="/rules" title={rule ? "Edit rule" : "New rule"} />
      {cards.length ? <SplitForm editor cards={cards} id={rule?.id} name={rule?.name ?? ""} /> : <Body className="mt-6">You have no cards yet. Add one first.</Body>}
    </Screen>
  );
}
