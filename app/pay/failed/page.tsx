import { CtaButton, Spacer, Svg, Glyphs, BottomBar } from "@/components/ui";
import { Actions2, GLOW_RED, Receipt, StatusScreen } from "@/components/pay";

/** 04n Payment failed */
export default function PaymentFailed() {
  return (
    <StatusScreen
      tone="fail"
      glows={GLOW_RED}
      icon="p-x-28"
      iconSize={28}
      lead="Payment "
      strong="failed"
      sub="M-Pesa couldn't complete this payment. No money left Rent."
    >
      <Receipt
        bg="bg-[#f8717114]"
        rows={[
          ["To", "KPLC Prepaid"],
          ["From", "Rent"],
          ["Amount", "KES 9,000"],
          ["Reason", "M-Pesa timeout"],
          ["Reference", "FAIL-70218"],
        ]}
      />
      <div className="mt-3 flex w-full items-center gap-2 rounded-[18px] bg-[#10b9811f] px-[14px] py-[10px]">
        <Svg name="p-check-14g" className="size-[14px]" />
        <p className="text-[12px]/[15px] font-medium whitespace-nowrap text-leaf"><Glyphs>{"Rent balance unchanged · KES 15,000"}</Glyphs></p>
      </div>
      <Spacer />
      <BottomBar>
        <CtaButton href="/pay/review">Try again</CtaButton>
      
      <Actions2 items={[["p-swap-18", "Change card", "/pay/source"], ["p-close-18", "Cancel", "/pay"]]} className="mt-[10px]" />
      </BottomBar>
    </StatusScreen>
  );
}
