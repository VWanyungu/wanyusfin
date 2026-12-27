import { redirect } from "next/navigation";

/** Paybill amount is a step of the send form, which holds the real data. */
export default function PaybillAmount() {
  redirect("/pay/send?mode=paybill");
}
