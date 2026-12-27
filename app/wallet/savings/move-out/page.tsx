import { Bold, CtaButton, Screen, Title, Glyphs, BottomBar } from "@/components/ui";
import { Input, Labeled, Pill } from "@/components/form";
import { Choice, Header } from "@/components/cards";

const Preset = () => (
  <span className="rounded-[10px] bg-[#10b98129] px-2 py-[3px] text-[10px]/[13px] font-semibold whitespace-nowrap text-mint">Saved preset</span>
);

const H = ({ children }: { children: string }) => <h2 className="text-[17px]/[21px] font-semibold tracking-[-0.01em]">{children}</h2>;

export default function MoveOut() {
  return (
    <Screen className="pt-8 pb-10">
      <Header back="/wallet/savings" title="Move out" />
      <div className="mt-6 flex flex-col gap-2">
        <p className="text-[14px]/[18px] text-muted"><Glyphs>{"From Savings · KES 8,000 in the app"}</Glyphs></p>
        <Title size={34} lh={40}>
          Send to <Bold>a fund</Bold>
        </Title>
      </div>

      <div className="mt-5 flex flex-col gap-[10px]">
        <Choice on icon="icon-mmf" name="Money Market Fund" sub="MMF · interest accrues daily" />
        <Choice icon="icon-cds" name="CDS account" sub="Stocks and bonds" />
        <Choice icon="icon-spf" name="Special purpose fund" sub="Your own fund or SACCO" />
      </div>

      <div className="mt-6 flex flex-col gap-[14px]">
        <H>Paybill details</H>
        <Labeled label="Paybill number">
          <Input right={<Preset />}>600100</Input>
        </Labeled>
        <Labeled label="Account number">
          <Input right={<Preset />}>SAV-5562</Input>
        </Labeled>
        <p className="text-[12px]/[15px] whitespace-nowrap text-muted">Prefilled from your preset. You can edit them anytime.</p>
      </div>

      <div className="mt-6 flex flex-col gap-[14px]">
        <H>Amount</H>
        <div className="flex items-end gap-2 rounded-3xl bg-fg/7 px-[22px] py-5">
          <span className="text-[18px]/[23px] font-medium text-sage">KES</span>
          <span className="text-[38px]/[48px] font-bold tracking-[-0.03em]">5,000</span>
        </div>
        <div className="flex gap-2">
          <Pill>1,000</Pill>
          <Pill on>5,000</Pill>
          <Pill>All 8,000</Pill>
        </div>
        <p className="rounded-[18px] bg-fg/6 px-[14px] py-3 text-[12px]/[18px] text-sage">
          Sent from your wallet by M-Pesa Paybill. It still counts toward Savings as &quot;Held outside&quot;.
        </p>
      </div>

      <BottomBar>
        <CtaButton lg href="/wallet/savings">
          Send KES 5,000 via Paybill
        </CtaButton>
      </BottomBar>
    </Screen>
  );
}
