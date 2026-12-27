import { PhoneForm } from "@/components/auth";
import { Bold, MenuButton, Screen, Title } from "@/components/ui";

/** 01b Sign up - phone */
export default function SignUpPhone() {
  return (
    <Screen>
      <MenuButton back="/login" />
      <div className="mt-7 flex flex-col gap-[10px]">
        <p className="text-[14px]/[18px] text-muted">Create your account</p>
        <Title size={38} lh={44}>
          Enter your
          <br />
          <Bold>phone number</Bold>
        </Title>
      </div>
      <PhoneForm />
    </Screen>
  );
}
