import { redirect } from "next/navigation";
import { after } from "next/server";
import { AddMoneyTabs } from "@/components/add-money";
import { Header } from "@/components/cards";
import { Screen } from "@/components/ui";
import { currentUid } from "@/lib/cards";
import { q } from "@/lib/db";
import { pullSoon } from "@/lib/deposit";
import { listRules } from "@/lib/split-rules";

/** 06 Add money – receive and STK push */
export default async function AddMoney() {
  const uid = await currentUid();
  if (!uid) redirect("/login");
  after(pullSoon); // the live alert announces anything it finds
  const [[user], rules] = await Promise.all([q<{ phone: string }>("SELECT phone FROM users WHERE id = $1", [uid]), listRules(uid)]);
  if (!user) redirect("/login");
  return (
    <Screen>
      <Header back="/home" title="Add money" />
      <AddMoneyTabs paybill={process.env.MPESA_PAYBILL ?? ""} phone={user.phone} rules={rules.map((r) => r.name)} />
    </Screen>
  );
}
