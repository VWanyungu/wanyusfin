"use client";

import Link from "next/link";
import { Svg } from "./ui";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** 24px line icons, drawn with a 1.5 stroke. */
const ICONS = {
  home: "M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z",
  cards: "M3.5 7.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2zM3.5 10h17M7 15h3",
  move: "M5 8.5h13M15 5l3.5 3.5L15 12M19 15.5H6M9 12l-3.5 3.5L9 19",
  pay: "M20 4 3.5 10.5 10 14l3.5 6.5zM10 14l4-4",
  scheduled: "M4.5 7a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2zM4.5 10h15M8.5 3v4M15.5 3v4",
  activity: "M3.5 12h4l2.5-6.5 4 13 2.5-6.5h4",
  split: "M12 20v-7M12 13 6 7M12 13l6-6M6 11.5V7h4.5M13.5 7H18v4.5",
  add: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17M12 8.5v7M8.5 12h7",
  bell: "M6.5 10a5.5 5.5 0 0 1 11 0c0 5 2 6.5 2 6.5h-15s2-1.5 2-6.5M10 19.5a2.2 2.2 0 0 0 4 0",
  settings: "m12 3 7.8 4.5v9L12 21l-7.8-4.5v-9zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
  help: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 16.5v.01",
  moon: "M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5",
  logout: "M9 7.5V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-2.5M3.5 12H14M11 8.5l3.5 3.5-3.5 3.5",
  back: "M19 12H5M10.5 6.5 5 12l5.5 5.5",
  login: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M5 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5",
} as const;

type IconName = keyof typeof ICONS;

const Icon = ({ name }: { name: IconName }) => (
  <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-[22px] shrink-0">
    <path d={ICONS[name]} />
  </svg>
);

const GROUPS: [string, string, IconName][][] = [
  [["Home", "/home", "home"], ["Cards", "/wallet", "cards"], ["Move money", "/wallet/move", "move"], ["Pay", "/pay/send", "pay"], ["Scheduled payments", "/pay/scheduled", "scheduled"]],
  [["Activity", "/activity", "activity"], ["Split rules", "/rules", "split"], ["Add money", "/add-money", "add"], ["Notifications", "/notifications", "bell"]],
  [["Settings", "/settings", "settings"], ["Help and support", "/settings/help", "help"]],
];

export function useLogout() {
  const router = useRouter();
  return async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  };
}

const SIGNING_IN = ["/signup", "/verify", "/pin"];

/** Notifications bell, hamburger button and slide-in side menu: the header controls for the whole app. `back` adds a "Back" entry. */
export function MenuButton({ back }: { back?: string }) {
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<{ phone: string; name: string | null } | null>(null);
  const [dark, setDark] = useState(true);
  const path = usePathname();
  const logout = useLogout();
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    let live = true;
    fetch("/api/me")
      .then(async (r) => {
        const me = r.ok ? await r.json() : null;
        if (live) setUser(me);
      })
      .catch(() => {});
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", esc);
    return () => {
      live = false;
      removeEventListener("keydown", esc);
    };
  }, [open]);

  const show = () => {
    setDark(localStorage.getItem("menu-theme") !== "light");
    setOpen(true);
  };
  const toggleDark = () => {
    localStorage.setItem("menu-theme", dark ? "light" : "dark");
    document.documentElement.dataset.theme = dark ? "light" : "dark";
    setDark(!dark);
  };

  const hover = "hover:bg-fg/5";
  const row = `flex h-11 w-full shrink-0 items-center gap-4 rounded-[14px] px-3 text-left text-[15px]/[20px] font-medium transition-colors duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${hover}`;
  const group = `flex flex-col border-t px-3 py-2 border-fg/8`;
  const faint = "text-fg/50";
  const item = (label: string, href: string, icon: IconName) => (
    <Link key={href} href={href} onClick={close} aria-current={path === href ? "page" : undefined} className={`${row} ${path === href ? "bg-fg/8" : ""}`}>
      <Icon name={icon} />
      {label}
    </Link>
  );
  const bar = <span className="h-[1.5px] w-4 rounded-[1px] bg-fg" />;

  return (
    <>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        {/* No notifications to open before the account exists. */}
        {!SIGNING_IN.includes(path) && (
          <Link href="/notifications" aria-label="Notifications" className="flex size-9 items-center justify-center rounded-full bg-fg/8">
            <Svg name="icon-bell" className="size-[22px]" />
          </Link>
        )}
        <button type="button" aria-label="Menu" aria-expanded={open} onClick={show} className="flex size-9 shrink-0 flex-col items-center justify-center gap-[3px] rounded-full bg-fg/8">
          {bar}
          {bar}
          {bar}
        </button>
      </div>
      {open && (
        <div role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-50">
          <nav className={`absolute inset-0 flex animate-menu-in flex-col overflow-y-auto pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] transition-colors duration-500 motion-reduce:animate-none bg-surface text-fg`}>
            <div className="flex shrink-0 items-center gap-3 px-6 py-5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[18px]/[23px] font-semibold tracking-[-0.01em]">{user ? (user.name ?? user.phone) : "Wanyus FinApp"}</p>
                {user && !user.name ? (
                  // No name until ID details are saved.
                  <Link href="/kyc" onClick={close} className="text-[12px]/[17px] font-semibold text-mint">
                    Add your name
                  </Link>
                ) : (
                  <p className={`truncate text-[12px]/[17px] ${faint}`}>{user ? user.phone : "Not signed in"}</p>
                )}
              </div>
              <button type="button" aria-label="Close menu" autoFocus onClick={close} className="flex size-9 shrink-0 items-center justify-center rounded-full bg-fg/8">
                <svg aria-hidden viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="size-4">
                  <path d="m3 3 14 14M17 3 3 17" />
                </svg>
              </button>
            </div>
            {back && back !== "#" && <div className={group}>{item("Back", back, "back")}</div>}
            {user ? (
              GROUPS.map((g) => (
                <div key={g[0][1]} className={group}>
                  {g.map((l) => item(...l))}
                </div>
              ))
            ) : (
              <div className={group}>
                {item("Log in", "/login", "login")}
                {item("Create account", "/signup", "add")}
              </div>
            )}
            <div className={group}>
              <button type="button" role="switch" aria-checked={dark} onClick={toggleDark} className={row}>
                <Icon name="moon" />
                <span className="flex-1">Dark mode</span>
                <span aria-hidden className={`flex h-[18px] w-8 rounded-full p-[2px] transition-colors duration-300 ${dark ? "bg-[#5fd0a0]" : "bg-[#d9d9d9]"}`}>
                  <span className={`size-[14px] rounded-full bg-[#fff] transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${dark ? "translate-x-[14px]" : ""}`} />
                </span>
              </button>
            </div>
            {user && (
              <div className={`${group} mt-auto`}>
                <button type="button" onClick={logout} className={row}>
                  <Icon name="logout" />
                  Log out
                </button>
              </div>
            )}
          </nav>
        </div>
      )}
    </>
  );
}
