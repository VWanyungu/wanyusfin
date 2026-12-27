import { redirect } from "next/navigation";

/** PIN entry is a step of the send form, which holds the real data. */
export default function ConfirmPin() {
  redirect("/pay/send");
}
