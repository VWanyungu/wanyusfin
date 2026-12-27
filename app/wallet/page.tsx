import Link from "next/link";
import { Bold, MenuButton, Screen, Svg, Title, Glyphs } from "@/components/ui";
import { redirect } from "next/navigation";
import { CardCarousel } from "@/components/card-carousel";
import { kes } from "@/lib/activity";
import { currentUid, isLocked, listCards } from "@/lib/cards";

export default async function AllCards() {
  const uid = await currentUid();
  if (!uid) redirect("/login");
  const all = await listCards(uid);
  const active = all.filter((c) => c.status === "active" && !isLocked(c));
  const locked = all.filter((c) => c.status === "active" && isLocked(c));
  const archived = all.filter((c) => c.status === "archived").length;
  return (
    <Screen className="pt-8 pb-7">
      <MenuButton />
      <div className="mt-5 flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <Title size={36} lh={42}>
            My <Bold>cards</Bold>
          </Title>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/wallet/move" className="flex h-12 items-center gap-2 rounded-3xl bg-fg/8 px-5 text-[14px]/[18px] font-semibold">
            <Svg name="icon-move-money" className="size-5" />
            Move
          </Link>
          <Link href="/wallet/new" aria-label="New card" className="flex size-12 items-center justify-center rounded-3xl bg-brand">
            <Svg name="icon-plus-22" className="size-[22px]" />
          </Link>
        </div>
      </div>

      {/* -mx-6: the carousel runs to the screen edges and pads itself, as on Home. */}
      <div className="-mx-6">
        {active.length > 0 && <CardCarousel cards={active} kes={kes} head={<p className="text-[13px]/[16px] font-semibold text-mist"><Glyphs>{`Active · ${active.length}`}</Glyphs></p>} />}
        {locked.length > 0 && (
          <CardCarousel
            cards={locked}
            kes={kes}
            head={
              <div className="flex items-center gap-2">
                <Svg name="lock-16" className="size-4" />
                <p className="text-[13px]/[16px] font-semibold text-mist"><Glyphs>{`Locked · ${locked.length}`}</Glyphs></p>
              </div>
            }
          />
        )}
      </div>

      <div className="mt-7 flex items-center gap-3 rounded-[20px] bg-fg/7 py-4 pr-4 pl-5">
        <Svg name="archive-20" className="size-5" />
        <p className="min-w-px flex-1 text-[15px]/[19px] font-medium"><Glyphs>{`Archived cards · ${archived}`}</Glyphs></p>
        <Svg name="icon-chevron-right" className="size-5" />
      </div>
    </Screen>
  );
}
