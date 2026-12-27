import { Screen } from "@/components/ui";

// Suspense boundary for the starter cards screen, which reads the session cookie and the user's cards at request time.
export default function Loading() {
  return <Screen>{null}</Screen>;
}
