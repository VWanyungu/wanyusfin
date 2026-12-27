import { redirect } from "next/navigation";

/** Review is a step of the send form, which holds the real data. */
export default function ReviewPayment() {
  redirect("/pay/send");
}
