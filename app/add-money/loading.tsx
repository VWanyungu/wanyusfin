import { Screen } from "@/components/ui";

// Suspense boundary for the Add money screen, which reads the session cookie and the account number at request time.
export default function Loading() {
  return <Screen className="pt-8 pb-10">{null}</Screen>;
}
