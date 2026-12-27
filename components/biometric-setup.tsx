"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { EnrollPin, useBiometricsAvailable } from "./passkey";
import { BottomBar, CtaButton, Spacer, TextLink } from "./ui";

/** Onboarding: turn biometrics on, or skip. The PIN keypad replaces the intro so it fits a phone screen. */
export function BiometricSetup({ children }: { children: ReactNode }) {
  const router = useRouter();
  const available = useBiometricsAvailable();
  const [asking, setAsking] = useState(false);
  if (asking)
    return (
      <div className="flex flex-1 flex-col justify-center">
        <EnrollPin onDone={() => router.push("/kyc")} onCancel={() => setAsking(false)} />
      </div>
    );
  return (
    <>
      {children}
      <Spacer />
      <BottomBar>
        {available === false && <p className="pb-3 text-center text-[13px]/[16px] text-muted">This device has no fingerprint or face unlock the browser can use.</p>}
        <CtaButton disabled={!available} onClick={() => setAsking(true)}>
          Enable biometrics
        </CtaButton>
        <TextLink href="/kyc">Not now</TextLink>
      </BottomBar>
    </>
  );
}
