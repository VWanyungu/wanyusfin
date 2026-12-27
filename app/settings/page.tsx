import Link from "next/link";
import { redirect } from "next/navigation";
import { LogoutRow } from "@/components/auth";
import { Cap } from "@/components/pay";
import { Group, SRow } from "@/components/settings";
import { DefaultCardRow } from "@/components/settings-controls";
import { MenuButton, Screen, Svg, Glyphs } from "@/components/ui";
import { currentUid, listCards } from "@/lib/cards";
import { q } from "@/lib/db";
import { formatPhone } from "@/lib/phone";

/** 07b Settings */
export default async function Settings() {
  const uid = await currentUid();
  if (!uid) redirect("/login");
  const [[user], cards] = await Promise.all([
    q<{ name: string | null; phone: string; defaultCard: string | null }>('SELECT name, phone, default_card AS "defaultCard" FROM users WHERE id = $1', [uid]),
    listCards(uid),
  ]);
  if (!user) redirect("/login");
  const active = cards.filter((c) => c.status === "active");
  const initials = user.name?.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  return (
    <Screen className="pt-8 pb-7">
      <MenuButton />
      <h1 className="mt-5 text-[30px]/[38px] font-extrabold tracking-[-0.03em]">Settings</h1>

      <Link href="/kyc?from=settings" className="mt-[14px] flex w-full items-center gap-[14px] rounded-[28px] bg-fg/7 p-4">
        <span className="flex size-[60px] shrink-0 items-center justify-center rounded-[30px] bg-[#10b98140] text-[22px]/[28px] font-semibold text-pale">{initials ?? <Svg name="s-profile" className="size-6" />}</span>
        <div className="flex min-w-px flex-1 flex-col items-start gap-[3px] whitespace-nowrap">
          <p className="max-w-full truncate text-[17px]/[21px] font-bold">{user.name ?? "Add your name"}</p>
          <p className="text-[12px]/[15px] text-muted">{formatPhone(user.phone)}</p>
          {/* Only the phone is checked (by SMS code); ID details are self-declared. */}
          <span className="flex items-center gap-1 rounded-[10px] bg-[#10b9812e] py-[3px] pr-[9px] pl-2 text-[11px]/[14px] font-semibold text-mint">
            <Svg name="s-check-11" className="size-[11px]" />
            Phone verified
          </span>
        </div>
        <Svg name="s-chev-18" className="size-[18px]" />
      </Link>

      <Cap className="mt-4">Security</Cap>
      <Group className="mt-2">
        <SRow icon="s-lock" title="PIN, auto-lock and devices" href="/settings/security" />
      </Group>

      <Cap className="mt-[14px]">Preferences</Cap>
      <Group className="mt-2">
        <SRow icon="s-bell" title="Notifications" href="/settings/notifications" />
        <DefaultCardRow cards={active.map(({ id, name }) => ({ id, name }))} value={active.some((c) => c.id === user.defaultCard) ? user.defaultCard! : ""} />
        <SRow icon="s-currency" title="Currency" value="KES" chev={false} />
      </Group>

      <Cap className="mt-[14px]">Support</Cap>
      <Group className="mt-2">
        <SRow icon="s-help" title="Help and support" href="/settings/help" />
        <SRow icon="s-doc" title="Terms and privacy" value="Not published yet" chev={false} />
      </Group>

      <Group className="mt-[14px]">
        <LogoutRow />
      </Group>
      <p className="mt-[10px] text-[11px]/[14px] whitespace-nowrap text-faint"><Glyphs>{"Wanyus FinApp · v1.0.0"}</Glyphs></p>
    </Screen>
  );
}
