import Link from "next/link";
import { LoginForm } from "@/components/auth";
import { PIN_GLOWS, Screen } from "@/components/ui";

/** 07 Login / Unlock */
export default function Login() {
  return (
    <Screen glows={PIN_GLOWS} fade={{ top: 40, h: 220, stop: 90 }} className="pt-8 pb-9">
      <LoginForm>
        <p className="mt-5 flex justify-center gap-[6px] text-[14px]/[18px]">
        <span className="text-muted">New here?</span>
        <Link href="/signup" className="font-semibold text-mint">
          Create an account
        </Link>
      </p>
      </LoginForm>
    </Screen>
  );
}
