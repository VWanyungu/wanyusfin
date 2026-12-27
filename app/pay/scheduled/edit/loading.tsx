import { Screen } from "@/components/ui";

// Suspense boundary for the schedule pages, which read the session cookie and the database at request time.
export default function Loading() {
  return <Screen className="pt-8 pb-7">{null}</Screen>;
}
