import { Header } from "@/components/cards";
import { Cap, Seg } from "@/components/pay";
import { Screen, Spacer, Svg, Glyphs } from "@/components/ui";

type Payee = { c: string; name: string; kind: string; detail: string; when: string; star?: boolean; person?: boolean };

const FAVORITES: Payee[] = [
  { c: "M", name: "Mama", kind: "Person", detail: "0722 000 111", when: "Today", star: true, person: true },
  { c: "L", name: "Landlord", kind: "Paybill", detail: "Paybill 123456 · Acc A12", when: "1 Dec", star: true },
  { c: "K", name: "KPLC – meter 1234567", kind: "Paybill", detail: "Paybill 888880", when: "Today", star: true },
  { c: "N", name: "Naivas", kind: "Till", detail: "Till 5123456", when: "Yesterday", star: true },
];
const OTHERS: Payee[] = [
  { c: "J", name: "James Kariuki", kind: "Person", detail: "0711 444 555", when: "2 weeks ago", person: true },
  { c: "Q", name: "Quickmart", kind: "Till", detail: "Till 5009876", when: "3 weeks ago" },
  { c: "W", name: "Nairobi Water", kind: "Paybill", detail: "Paybill 444400 · Acc 90021", when: "Last month" },
];

const Row = ({ p }: { p: Payee }) => (
  <div className="flex w-full items-center gap-3 py-2">
    <span className={`flex size-[46px] shrink-0 items-center justify-center rounded-[23px] text-[17px]/[21px] font-semibold ${p.person ? "bg-fg/10" : "bg-[#10b98133] text-pale"}`}>{p.c}</span>
    <div className="flex min-w-px flex-1 flex-col gap-[2px]">
      <p className="text-[15px]/[19px] font-semibold whitespace-nowrap">{p.name}</p>
      <div className="flex items-center gap-[6px] whitespace-nowrap">
        <span className="rounded-[6px] bg-fg/10 px-[6px] py-px text-[10px]/[13px] font-semibold text-sage">{p.kind}</span>
        <span className="text-[12px]/[15px] text-muted"><Glyphs>{p.detail}</Glyphs></span>
      </div>
    </div>
    <div className="flex flex-col items-end gap-[3px]">
      <Svg name={p.star ? "p-star-on" : "p-star-off"} className="size-[18px]" />
      <span className="text-[11px]/[14px] whitespace-nowrap text-muted">{p.when}</span>
    </div>
  </div>
);

/** 04p Saved payees */
export default function SavedPayees() {
  return (
    <Screen>
      <Header back="/pay" title="Saved payees" more="#" moreIcon="p-add-22" />
      <div className="mt-[14px] flex w-full items-center gap-[10px] rounded-[22px] bg-fg/8 px-[18px] py-[14px]">
        <Svg name="p-search-20" className="size-5" />
        <span className="text-[15px]/[19px] text-fg/40">Search payees</span>
      </div>
      <Seg className="mt-3" items={["All", "People", "Tills", "Paybills"]} />
      <Cap className="mt-[14px]">Favorites</Cap>
      <div className="mt-1 flex w-full flex-col">
        {FAVORITES.map((p) => (
          <Row key={p.name} p={p} />
        ))}
      </div>
      <Cap className="mt-[10px]">Others</Cap>
      <div className="mt-1 flex w-full flex-col">
        {OTHERS.map((p) => (
          <Row key={p.name} p={p} />
        ))}
      </div>
      <Spacer />
      <div className="flex w-full items-center justify-center gap-2">
        <Svg name="p-arrow-left-14" className="size-[14px]" />
        <span className="text-[12px]/[15px] whitespace-nowrap text-faint">Swipe a payee to edit or delete</span>
      </div>
    </Screen>
  );
}
