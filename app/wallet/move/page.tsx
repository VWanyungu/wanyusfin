import { redirect } from "next/navigation";
import { Screen } from "@/components/ui";
import { MoveForm } from "@/components/move";
import { Header } from "@/components/cards";
import { currentUid, isLocked, listCards } from "@/lib/cards";
import { q } from "@/lib/db";

export default async function MoveMoney({ searchParams }: { searchParams: Promise<{ to?: string }> }) {
  const uid = await currentUid();
  if (!uid) redirect("/login");
  const [{ to }, all, [user]] = await Promise.all([searchParams, listCards(uid), q<{ unallocated: number }>("SELECT unallocated FROM users WHERE id = $1", [uid])]);
  if (!user) redirect("/login");
  const cards = all.filter((c) => c.status === "active").map((c) => ({ id: c.id, name: c.name, balance: c.balance, icon: c.icon, color: c.color, locked: isLocked(c) }));
  return (
    <Screen className="pt-8 pb-7">
      <Header back="/wallet" title="Move money" />
      <MoveForm key={to} cards={cards} unallocated={user.unallocated} initialTo={to} />
    </Screen>
  );
}
