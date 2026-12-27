import Link from "next/link";
import { CtaButton, Spacer, Svg, BottomBar } from "@/components/ui";
import { GLOW_AMBER, Receipt, StatusScreen } from "@/components/pay";

const Step = ({ state, children }: { state: "done" | "now" | "todo"; children: string }) => (
  <div className="flex items-center gap-3">
    {state === "done" ? (
      <span className="flex size-6 shrink-0 items-center justify-center rounded-xl bg-brand">
        <Svg name="p-check-13w" className="size-[13px]" />
      </span>
    ) : state === "now" ? (
      <Svg name="p-dot-24" className="size-6 shrink-0" />
    ) : (
      <span className="size-6 shrink-0 rounded-xl border-[1.5px] border-solid border-fg/25" />
    )}
    <p className={`text-[14px]/[18px] whitespace-nowrap ${state === "todo" ? "text-muted" : "font-semibold"}`}>{children}</p>
  </div>
);

/** 04o Payment pending */
export default function PaymentPending() {
  return (
    <StatusScreen
      tone="wait"
      glows={GLOW_AMBER}
      icon="p-spinner-30"
      iconSize={30}
      lead="Waiting "
      strong="for M-Pesa"
      sub="This can take up to a minute. KES 9,027 is held on Rent until it clears."
    >
      <div className="mt-[22px] flex w-full flex-col gap-[14px] rounded-[28px] bg-fg/7 px-[18px] py-4">
        <Step state="done">Payment sent</Step>
        <Step state="now">Waiting for confirmation</Step>
        <Step state="todo">Receipt ready</Step>
      </div>
      <Receipt
        className="mt-3"
        rows={[
          ["To", "KPLC Prepaid"],
          ["Amount", "KES 9,000"],
          ["Started", "21 Dec 2026 · 11:14"],
        ]}
      />
      <Spacer />
      <BottomBar>
        <CtaButton href="/home">Back to home</CtaButton>
      
      <Link href="/pay/success" className="mt-[10px] flex w-full items-center justify-center gap-2 rounded-[26px] bg-fg/8 py-[15px]">
        <Svg name="p-refresh-18" className="size-[18px]" />
        <span className="text-[14px]/[18px] font-semibold">Check status</span>
      </Link>
      </BottomBar>
    </StatusScreen>
  );
}
