import { CtaButton, Spacer, BottomBar } from "@/components/ui";
import { Actions2, Receipt, StatusScreen } from "@/components/pay";

/** 04m Payment success */
export default function PaymentSuccess() {
  return (
    <StatusScreen tone="ok" icon="p-check-30" iconSize={30} lead="Paid " strong="KES 9,027" sub="to KPLC Prepaid · from Rent">
      <Receipt
        rows={[
          ["M-Pesa code", "SLK4X9Q2T1"],
          ["Date", "21 Dec 2026 · 11:14"],
          ["Account", "1234567"],
          ["Amount", "KES 9,000"],
          ["Fee", "KES 27"],
          ["Total", "KES 9,027", true],
        ]}
      />
      <Actions2 items={[["p-share-18", "Share", "#"], ["p-save-18", "Save", "#"]]} className="mt-3" />
      <Spacer />
      <BottomBar>
        <CtaButton href="/home">Done</CtaButton>
      </BottomBar>
    </StatusScreen>
  );
}
