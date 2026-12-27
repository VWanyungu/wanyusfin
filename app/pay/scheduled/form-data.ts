import { redirect } from "next/navigation";
import { currentUid, listCards } from "@/lib/cards";
import { q } from "@/lib/db";
import type { Payee } from "@/lib/phone";

/** What the new and edit forms both need. */
export async function formData() {
  const uid = await currentUid();
  if (!uid) redirect("/login");
  const [[user], cards, favourites] = await Promise.all([
    q<{ unallocated: number }>("SELECT unallocated FROM users WHERE id = $1", [uid]),
    listCards(uid),
    q<Payee>("SELECT mode, number, account, nickname AS name FROM favourites WHERE user_id = $1 ORDER BY lower(nickname)", [uid]),
  ]);
  if (!user) redirect("/login");
  return {
    uid,
    props: {
      cards: cards.filter((c) => c.status === "active").map(({ id, name, balance, icon, color, lockOn, mode }) => ({ id, name, balance, icon, color, locked: lockOn && mode === 0 })),
      unallocated: user.unallocated,
      favourites,
    },
  };
}
