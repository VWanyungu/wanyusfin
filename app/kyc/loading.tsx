import { Screen } from "@/components/ui";

// Suspense boundary for the ID details screen, which reads the session cookie and the saved details at request time.
export default function Loading() {
  return <Screen>{null}</Screen>;
}
