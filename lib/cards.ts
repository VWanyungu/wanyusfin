import { randomBytes, randomInt } from "node:crypto";
import type { PoolClient } from "pg";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { isDuplicate, q, tx } from "./db";
import { byPhone, METHODS, payeeDetail, refuseSend, type Payee, fromKey } from "./phone";
import { COOKIE, issuedAt, readSession } from "./session";
import type { Card } from "./store";

export type { Card };
export const ICON_COUNT = 6;
export const COLOR_COUNT = 6;

// Column list that maps the table onto the Card type.
const COLS = `user_id AS uid, id, name, purpose, icon, color, balance, last4, min, lock_on AS "lockOn", mode, payees, status`;
const TAKEN = "You already have a card with that name";

/** The signed-in user's id, or null. */
export async function currentUid() {
  const token = (await cookies()).get(COOKIE)?.value;
  await io(); // readSession checks expiry with Date.now(), which must not run in a prerender
  const s = readSession(token);
  if (s?.stage !== "full") return null;
  // "Sign out of all other devices" and a PIN change move sessions_from past older sessions.
  return (await q("SELECT 1 FROM users WHERE id = $1 AND sessions_from <= $2", [s.uid, issuedAt(s)])).length ? s.uid : null;
}

export const listCards = (uid: string) => q<Card>(`SELECT ${COLS} FROM cards WHERE user_id = $1 ORDER BY seq`, [uid]);

export const getCard = async (uid: string, id: string) => (await listCards(uid)).find((c) => c.id === id);

/** "Locked" = no spending at all. Everything else active is spendable. */
export const isLocked = (c: Card) => c.lockOn && c.mode === 0;

export type CardInput = Pick<Card, "name" | "purpose" | "icon" | "color" | "min" | "lockOn" | "mode" | "payees">;

/** Validate untrusted JSON into card fields; returns an error string instead on bad input. */
/** `kept` = payees already on the card, which stay valid even if saved as a name. */
export function parseCard(b: unknown, kept: string[] = []): CardInput | string {
  const x = (b ?? {}) as Record<string, unknown>;
  const name = typeof x.name === "string" ? x.name.trim() : "";
  const purpose = typeof x.purpose === "string" ? x.purpose.trim() : "";
  const int = (v: unknown, max: number) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max;
  if (!name || name.length > 20) return "Card name must be 1–20 characters";
  if (purpose.length > 60) return "Purpose is too long";
  if (!int(x.icon, ICON_COUNT - 1) || !int(x.color, COLOR_COUNT - 1)) return "Pick an icon and a color";
  if (x.min !== null && !int(x.min, 999_999_999)) return "Minimum balance must be a whole amount";
  if (typeof x.lockOn !== "boolean" || !int(x.mode, 1)) return "Invalid lock setting";
  const payees = Array.isArray(x.payees) ? x.payees : [];
  if (payees.length > 20 || payees.some((p) => typeof p !== "string" || (!kept.includes(p) && !fromKey(p)))) return "Invalid payee list";
  return { name, purpose, icon: x.icon as number, color: x.color as number, min: x.min as number | null, lockOn: x.lockOn, mode: x.mode as number, payees: payees as string[] };
}

export async function createCard(uid: string, i: CardInput) {
  try {
    const [card] = await q<Card>(
      `INSERT INTO cards (user_id, id, name, purpose, icon, color, last4, min, lock_on, mode, payees) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING ${COLS}`,
      [uid, randomBytes(6).toString("hex"), i.name, i.purpose, i.icon, i.color, String(randomInt(1000, 10000)), i.min, i.lockOn, i.mode, i.payees],
    );
    return card;
  } catch (e) {
    if (isDuplicate(e)) return TAKEN; // cards_active_name: one active card per name, any case
    throw e;
  }
}

export async function updateCard(uid: string, id: string, i: CardInput) {
  try {
    const [card] = await q<Card>(
      `UPDATE cards SET name = $3, purpose = $4, icon = $5, color = $6, min = $7, lock_on = $8, mode = $9, payees = $10 WHERE user_id = $1 AND id = $2 AND status = 'active' RETURNING ${COLS}`,
      [uid, id, i.name, i.purpose, i.icon, i.color, i.min, i.lockOn, i.mode, i.payees],
    );
    return card ?? null;
  } catch (e) {
    if (isDuplicate(e)) return TAKEN;
    throw e;
  }
}

/** Archive a card, moving its balance to another active card or to the user's Unallocated pool. */
export async function archiveCard(uid: string, id: string, to: string) {
  // Nothing is written until the checks pass, so returning early inside the transaction is safe.
  return tx(async (c) => {
    const { rows } = await c.query<Card>(`SELECT ${COLS} FROM cards WHERE user_id = $1 AND id = $2 AND status = 'active' FOR UPDATE`, [uid, id]);
    const card = rows[0];
    if (!card) return null;
    // Archiving moves the money out, which would get round the lock without the PIN.
    if (card.lockOn) return `Unlock ${card.name} before archiving it`;
    if (to === "unallocated") await c.query("UPDATE users SET unallocated = unallocated + $2 WHERE id = $1", [uid, card.balance]);
    else {
      const moved = await c.query("UPDATE cards SET balance = balance + $3 WHERE user_id = $1 AND id = $2 AND status = 'active' AND id <> $4", [uid, to, card.balance, id]);
      if (!moved.rowCount) return "Pick where the money should go";
    }
    if (card.balance > 0) {
      const target = to === "unallocated" ? "Unallocated" : (await c.query("SELECT name FROM cards WHERE user_id = $1 AND id = $2", [uid, to])).rows[0].name;
      await logTransfer(c, uid, `${card.name} → ${target}`, id, to, card.balance);
    }
    await c.query("UPDATE cards SET balance = 0, status = 'archived' WHERE user_id = $1 AND id = $2", [uid, id]);
    return { ...card, balance: 0, status: "archived" as const };
  });
}

/** One "Between cards" history row. `card_moves` puts it in each card's own history with the right sign. */
function logTransfer(c: PoolClient, uid: string, title: string, from: string, to: string, amount: number) {
  const moves = Object.fromEntries([[from, -amount], [to, amount]].filter(([id]) => id !== "unallocated"));
  return c.query("INSERT INTO transactions (user_id, title, kind, method, category, amount, card_id, card_moves) VALUES ($1, $2, 'between', 'Between cards', 'Transfer', $3, $4, $5)", [
    uid,
    title,
    amount,
    to === "unallocated" ? from : to,
    moves,
  ]);
}

/** Move money between two active cards, or a card and "unallocated". Returns an error string if refused. */
export async function moveMoney(uid: string, from: string, to: string, amount: number) {
  if (!Number.isInteger(amount) || amount <= 0) return "Enter a whole amount";
  if (from === to) return "Pick two different places";
  // Nothing is written until the checks pass, so returning early inside the transaction is safe.
  return tx(async (c) => {
    // User row first, then cards: the same lock order as an incoming deposit.
    const [user] = (await c.query("SELECT unallocated FROM users WHERE id = $1 FOR UPDATE", [uid])).rows;
    const { rows: cards } = await c.query<Card>(`SELECT ${COLS} FROM cards WHERE user_id = $1 AND status = 'active' ORDER BY seq FOR UPDATE`, [uid]);
    const find = (id: string) => (id === "unallocated" ? { name: "Unallocated", balance: user.unallocated as number } : cards.find((x) => x.id === id));
    const source = find(from);
    const target = find(to);
    if (!source || !target) return "Card not found";
    if ("lockOn" in source && isLocked(source)) return `${source.name} is locked`;
    if (amount > source.balance) return `Not enough money in ${source.name}`;
    for (const [id, delta] of [[from, -amount], [to, amount]] as const) {
      if (id === "unallocated") await c.query("UPDATE users SET unallocated = unallocated + $2 WHERE id = $1", [uid, delta]);
      else await c.query("UPDATE cards SET balance = balance + $3 WHERE user_id = $1 AND id = $2", [uid, id, delta]);
    }
    await logTransfer(c, uid, `${source.name} → ${target.name}`, from, to, amount);
    return null;
  });
}

/** Debit a card (or "unallocated") for a payment and log it as pending. Returns an error string if refused, else the row's id. */
export async function sendMoney(uid: string, from: string, payee: Payee, amount: number) {
  const name = payee.name || payeeDetail(payee);
  return tx(async (c) => {
    const [user] = (await c.query("SELECT unallocated FROM users WHERE id = $1 FOR UPDATE", [uid])).rows;
    let left: number;
    if (from === "unallocated") {
      if (amount > user.unallocated) return "Not enough money in Unallocated";
      left = user.unallocated - amount;
      await c.query("UPDATE users SET unallocated = $2 WHERE id = $1", [uid, left]);
    } else {
      const [card] = (await c.query<Card>(`SELECT ${COLS} FROM cards WHERE user_id = $1 AND id = $2 AND status = 'active' FOR UPDATE`, [uid, from])).rows;
      if (!card) return "Card not found";
      const refused = refuseSend(card, amount, payee);
      if (refused) return refused;
      left = card.balance - amount;
      await c.query("UPDATE cards SET balance = $3 WHERE user_id = $1 AND id = $2", [uid, from, left]);
    }
    const { rows } = await c.query(
      "INSERT INTO transactions (user_id, title, kind, status, method, category, amount, card_id, counterparty_detail, balance_after, account) VALUES ($1, $2, 'out', 'pending', $7, $8, $3, $4, $5, $6, $9) RETURNING id",
      [uid, name, -amount, from === "unallocated" ? null : from, payeeDetail(payee), left, METHODS[payee.mode], byPhone(payee.mode) ? "Sent" : payee.mode === "till" ? "Shopping" : "Bills", payee.account || null],
    );
    return { id: Number(rows[0].id) };
  });
}
