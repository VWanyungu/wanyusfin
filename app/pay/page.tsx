import Link from "next/link";
import { Suspense } from "react";
import { currentUid } from "@/lib/cards";
import { payeeDetail } from "@/lib/phone";
import { shortDate } from "@/lib/schedule-date";
import { listSchedules } from "@/lib/schedules";
import { MenuButton, Screen, Svg, Title, Money, Glyphs } from "@/components/ui";
import { CARDS } from "@/components/split";
import { Faces, ListHead, MintRow, PayRow } from "@/components/pay";

const TILES = [
  ["p-send", "Send Money", "To a phone", CARDS[0].grad, "/pay/send"],
  ["p-till", "Pay Till", "Buy goods", CARDS[1].grad, "/pay/send?mode=till"],
  ["p-bill", "Pay Bill", "Paybill", CARDS[2].grad, "/pay/send?mode=paybill"],
] as const;

const RECENT = [
  ["K", "KPLC tokens", "Paybill 888880 · Acc 1234", "-KES 1,200", "from Bills"],
  ["N", "Naivas Supermarket", "Till 5123456", "-KES 2,340", "from Food"],
  ["M", "Mama", "0722 000 111", "-KES 3,000", "from Unallocated"],
  ["P", "Pesa Court Landlord", "Paybill 400200 · Acc B12", "-KES 25,000", "from Rent"],
];

const ScheduledRow = ({ sub }: { sub: string }) => <MintRow href="/pay/scheduled" icon="p-calendar" title="Scheduled payments" sub={sub} />;

async function NextScheduled() {
  const uid = await currentUid();
  const next = uid ? (await listSchedules(uid)).find((s) => !s.paused && s.nextDate) : undefined;
  return <ScheduledRow sub={next ? `Next: ${next.name || payeeDetail(next)} · ${shortDate(next.nextDate!)} · KES ${next.amount.toLocaleString("en-KE")}` : "Set up an automatic payment"} />;
}

export default function PayHub() {
  return (
    <Screen className="pt-8 pb-10">
      <MenuButton />
      <div className="mt-5 flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <Title size={36} lh={42}>
            Pay
          </Title>
        </div>
        <span className="flex size-9 items-center justify-center rounded-full bg-fg/8">
          <Svg name="p-search-22" className="size-[18px]" />
        </span>
      </div>

      <div className="mt-6 flex gap-[10px]">
        {TILES.map(([icon, name, sub, grad, href]) => (
          <Link
            key={name}
            href={href}
            className="on-color relative flex h-[150px] w-[107px] flex-col justify-between overflow-hidden rounded-[26px] py-4 pr-[14px] pl-4"
            style={{ background: `linear-gradient(118.15deg, ${grad[0]} 14.286%, ${grad[1]} 85.714%)` }}
          >
            <Svg name="p-sheen-tile" className="absolute top-[-50px] left-[40px] size-[120px]" />
            <span className="relative flex size-11 items-center justify-center rounded-[22px] bg-fg/20">
              <Svg name={icon} className="size-[22px]" />
            </span>
            <span className="relative flex flex-col gap-[2px] whitespace-nowrap">
              <span className="text-[15px]/[18px] font-semibold">{name}</span>
              <span className="text-[11px]/[14px] text-[#e7fff4cc]"><Glyphs>{sub}</Glyphs></span>
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-7 flex flex-col gap-[14px]">
        <ListHead title="Favorites" link="Saved payees" href="/pay/payees" />
        <Faces
          size={58}
          text={20}
          label={12}
          items={[
            ["M", "Mama"],
            ["L", "Landlord"],
            ["K", "KPLC", "text-pale"],
            ["N", "Naivas"],
            ["+", "Add"],
          ]}
        />
      </div>

      <div className="mt-7 flex flex-col gap-[6px]">
        <ListHead title="Recent" link="See all" />
        {RECENT.map(([c, name, sub, amount, from]) => (
          <PayRow
            key={name}
            c={c}
            name={name}
            sub={sub}
            right={
              <div className="flex flex-col items-end gap-[2px] whitespace-nowrap">
                <span className="text-[15px]/[19px] font-medium"><Money>{amount}</Money></span>
                <span className="text-[11px]/[14px] text-mint">{from}</span>
              </div>
            }
          />
        ))}
      </div>

      <div className="mt-5">
        <Suspense fallback={<ScheduledRow sub="Automatic payments" />}>
          <NextScheduled />
        </Suspense>
      </div>
    </Screen>
  );
}
