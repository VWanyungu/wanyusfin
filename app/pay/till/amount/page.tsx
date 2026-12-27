import { redirect } from "next/navigation";

/** Till amount is a step of the send form, which holds the real data. */
export default function TillAmount() {
  redirect("/pay/send?mode=till");
}
