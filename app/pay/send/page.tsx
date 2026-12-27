import { redirect } from "next/navigation";
import { SendForm } from "@/components/send-form";
import { currentUid, listCards } from "@/lib/cards";
import { q } from "@/lib/db";
import { METHODS, PAY_MODES, payeeOf, type Payee } from "@/lib/phone";

/** 04b / 04c Send money */
export default async function SendMoney({ searchParams }: { searchParams: Promise<{ mode?: string; again?: string; from?: string }> }) {
  const uid = await currentUid();
  if (!uid) redirect("/login");
  const [[user], cards, favourites, sent] = await Promise.all([
    q<{ unallocated: number; defaultCard: string | null }>('SELECT unallocated, default_card AS "defaultCard" FROM users WHERE id = $1', [uid]),
    listCards(uid),
    q<Payee>("SELECT mode, number, account, nickname AS name FROM favourites WHERE user_id = $1 ORDER BY lower(nickname)", [uid]),
    q<{ name: string; method: string; detail: string; account: string | null }>(
      `SELECT title AS name, method, counterparty_detail AS detail, account FROM transactions
       WHERE user_id = $1 AND method = ANY($2) AND counterparty_detail IS NOT NULL AND status <> 'failed' ORDER BY created_at DESC, id DESC LIMIT 200`,
      [uid, Object.values(METHODS)],
    ),
  ]);
  if (!user) redirect("/login");
  const { mode: asked, again, from } = await searchParams;
  const mode = PAY_MODES.find((m) => m === asked) ?? "send";
  // Most paid first; ties keep the newest. Counted here because old rows write the same number differently.
  const people = new Map<string, { payee: Payee; count: number }>();
  for (const s of sent) {
    const mode = PAY_MODES.find((m) => METHODS[m] === s.method)!;
    const payee = payeeOf(mode, s.detail, s.account, s.name);
    if (!payee) continue;
    const key = `${payee.mode} ${payee.number} ${payee.account}`;
    const p = people.get(key);
    if (p) p.count++;
    else people.set(key, { payee, count: 1 });
  }
  const frequent = [...people.values()].sort((a, b) => b.count - a.count).map((p) => p.payee);
  // "Pay again" on a transaction starts at the amount step with that payee.
  let initialTo: Payee | undefined;
  if (Number.isSafeInteger(Number(again))) {
    const [t] = await q<{ title: string; detail: string | null; account: string | null }>(
      "SELECT title, counterparty_detail AS detail, account FROM transactions WHERE user_id = $1 AND id = $2 AND method = $3",
      [uid, Number(again), METHODS[mode]],
    );
    initialTo = (t && payeeOf(mode, t.detail, t.account, t.title)) ?? undefined;
  }
  return (
    <SendForm
      key={`${mode}-${again}-${from}`}
      initialTo={initialTo}
      initialMode={mode}
      defaultFrom={from ?? user.defaultCard}
      cards={cards.filter((c) => c.status === "active").map(({ id, name, balance, icon, color, lockOn, mode }) => ({ id, name, balance, icon, color, locked: lockOn && mode === 0 }))}
      unallocated={user.unallocated}
      favourites={favourites}
      frequent={frequent}
    />
  );
}
