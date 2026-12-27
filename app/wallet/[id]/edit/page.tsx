import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Screen, Svg } from "@/components/ui";
import { Header } from "@/components/cards";
import { CardEditor } from "@/components/card-form";
import { currentUid, getCard } from "@/lib/cards";

export default async function EditCard({ params }: { params: Promise<{ id: string }> }) {
  const uid = await currentUid();
  if (!uid) redirect("/login");
  const { id } = await params;
  const c = await getCard(uid, id);
  if (!c || c.status !== "active") notFound();

  return (
    <Screen className="pt-8 pb-10">
      <Header back={`/wallet/${id}`} title="Edit card" />
      <CardEditor
        id={id}
        initial={{ name: c.name, purpose: c.purpose, icon: c.icon, color: c.color, lockOn: c.lockOn, mode: c.mode, payees: c.payees }}
        balance={`KES ${c.balance.toLocaleString("en-KE")}`}
        cta="Save changes"
      >
        <Link href={`/wallet/${id}/archive`} className="flex items-center justify-center gap-[10px] rounded-[28px] bg-fg/7 py-[18px]">
          <Svg name="icon-archive-white" className="size-5" />
          <span className="text-[15px]/[19px] font-semibold">Archive card</span>
        </Link>
      </CardEditor>
    </Screen>
  );
}
