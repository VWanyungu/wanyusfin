import { redirect } from "next/navigation";

/** Pay Bill is a step of the send form, which holds the real data. */
export default function PaybillDetails() {
  redirect("/pay/send?mode=paybill");
}
