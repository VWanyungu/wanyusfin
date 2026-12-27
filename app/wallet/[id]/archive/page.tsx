import { notFound, redirect } from "next/navigation";
import { Screen } from "@/components/ui";
import { Header, ICONS } from "@/components/cards";
import { ArchiveForm } from "@/components/archive-form";
import { currentUid, getCard, listCards } from "@/lib/cards";

export default async function ArchiveCard({ params }: { params: Promise<{ id: string }> }) {
  const uid = await currentUid();
  if (!uid) redirect("/login");
  const { id } = await params;
  const card = await getCard(uid, id);
  if (!card || card.status !== "active") notFound();
  const others = (await listCards(uid))
    .filter((c) => c.status === "active" && c.id !== id)
    .map((c) => ({ id: c.id, icon: ICONS[c.icon], name: c.name, balance: c.balance }));

  return (
    <Screen className="pt-8 pb-10">
      <Header back={`/wallet/${id}/edit`} title={`Archive ${card.name}`} />
      <ArchiveForm id={id} name={card.name} balance={card.balance} others={others} />
    </Screen>
  );
}
