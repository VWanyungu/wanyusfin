import { BiometricOptions } from "@/components/biometric-options";
import { Bold, Body, CtaButton, Screen, Spacer, StepHeader, Svg, TextLink, Title, BottomBar } from "@/components/ui";

/** 01e Biometrics setup */
export default function BiometricsSetup() {
  return (
    <Screen>
      <StepHeader back="/pin" done={3} skip="/kyc" />
      <div className="mx-auto mt-[34px] flex size-[150px] items-center justify-center rounded-[75px] bg-[#10b98124]">
        <div className="flex size-[104px] items-center justify-center rounded-[52px] bg-[#10b98138]">
          <Svg name="biometric" className="size-[54px]" />
        </div>
      </div>
      <div className="mt-7">
        <Title size={34} lh={40}>
          Unlock with
          <br />
          <Bold>a touch</Bold>
        </Title>
      </div>
      <Body className="mt-2">Use your fingerprint or face to open Wanyus FinApp. Your PIN still protects every payment.</Body>
      <BiometricOptions />
      <Spacer />
      <BottomBar>
<CtaButton href="/kyc">Enable biometrics</CtaButton>
      <TextLink href="/kyc">Not now</TextLink>
</BottomBar>
    </Screen>
  );
}
