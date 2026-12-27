import { VerifyForm } from "@/components/auth";
import { MenuButton, Screen } from "@/components/ui";

/** 01c Sign up - verify code */
export default function VerifyCode() {
  return (
    <Screen>
      <MenuButton back="/signup" />
      <VerifyForm />
    </Screen>
  );
}
