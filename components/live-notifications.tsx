"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import type { Notification } from "@/lib/notifications";
import { isQuiet, useAutoLock } from "./settings-controls";
import { toast } from "./toast";

const SIGNED_OUT = ["/", "/signup", "/verify", "/login", "/pin"];

/** Listens to the notification stream while signed in: toasts what is new and refreshes the page. */
export function LiveNotifications() {
  const signedIn = !SIGNED_OUT.includes(usePathname());
  const router = useRouter();
  const seen = useRef<Set<string> | null>(null);

  useAutoLock(signedIn);

  useEffect(() => {
    if (!signedIn) {
      seen.current = null; // the next account starts from its own list
      return;
    }
    const source = new EventSource("/api/notifications/stream");
    source.onmessage = (e) => {
      const list: Notification[] = JSON.parse(e.data);
      const fresh = seen.current ? list.filter((n) => !seen.current!.has(n.id)) : [];
      seen.current = new Set([...(seen.current ?? []), ...list.map((n) => n.id)]);
      if (!fresh.length) return;
      // One toast shows at a time: a failure first, otherwise the newest.
      const n = fresh.find((x) => x.icon === "failed") ?? fresh[0];
      if (!isQuiet()) toast(`${n.title}: ${n.body}`, n.icon === "failed" ? "error" : "info", n.icon === "failed" ? undefined : 5000);
      router.refresh();
    };
    return () => source.close();
  }, [signedIn, router]);

  return null;
}
