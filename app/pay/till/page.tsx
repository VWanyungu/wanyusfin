import { redirect } from "next/navigation";

/** Pay Till is a step of the send form, which holds the real data. */
export default function EnterTill() {
  redirect("/pay/send?mode=till");
}
