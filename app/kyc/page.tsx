import { redirect } from "next/navigation";
import { Header } from "@/components/cards";
import { KycForm, type Kyc } from "@/components/kyc-form";
import { Bold, Body, Screen, StepHeader, Title } from "@/components/ui";
import { currentUid } from "@/lib/cards";
import { q } from "@/lib/db";

/** 01f KYC - details */
export default async function KycDetails({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const uid = await currentUid();
  if (!uid) redirect("/login");
  const [user] = await q<Kyc>(
    `SELECT coalesce(name, '') AS name, coalesce(id_number, '') AS "idNumber", coalesce(dob::text, '') AS dob, coalesce(kra_pin, '') AS "kraPin" FROM users WHERE id = $1`,
    [uid],
  );
  if (!user) redirect("/login");
  const editing = (await searchParams).from === "settings";
  return (
    <Screen>
      {editing ? <Header back="/settings" title="Profile" /> : <StepHeader back="/biometrics" done={4} />}
      <div className="mt-5">
        <Title size={34} lh={40}>
          Tell us who
          <br />
          <Bold>you are</Bold>
        </Title>
      </div>
      <Body className="mt-2">Enter your details exactly as they appear on your national ID.</Body>
      <KycForm initial={user} next={editing ? "/settings" : undefined} />
    </Screen>
  );
}
