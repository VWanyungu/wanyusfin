import { Screen } from "@/components/ui";

// Suspense boundary for the wallet pages, which read the session cookie at request time.
export default function Loading() {
  return <Screen className="pt-8 pb-10">{null}</Screen>;
}
