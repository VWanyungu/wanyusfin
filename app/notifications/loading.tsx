import { Screen } from "@/components/ui";

// Suspense boundary: Notifications reads the session cookie and the database at request time.
export default function Loading() {
  return <Screen className="pt-8 pb-7">{null}</Screen>;
}
