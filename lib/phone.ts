/** Shared by the browser and the API routes. */
export const COUNTRIES = [
  { code: "KE", dial: "254" },
  { code: "UG", dial: "256" },
  { code: "TZ", dial: "255" },
  { code: "RW", dial: "250" },
];

/** "+<dial><9 digits>" or null. Accepts 712…, 0712… or 254712…. */
export function normalizePhone(dial: string, input: string): string | null {
  if (!COUNTRIES.some((c) => c.dial === dial)) return null;
  let d = input.replace(/\D/g, "");
  if (d.startsWith(dial) && d.length === dial.length + 9) d = d.slice(dial.length);
  d = d.replace(/^0/, "");
  return /^\d{9}$/.test(d) ? `+${dial}${d}` : null;
}

/** "+254712345678" -> "+254 712 345 678" */
export const formatPhone = (p: string) => p.replace(/^(\+\d{3})(\d{3})(\d{3})(\d{3})$/, "$1 $2 $3 $4");

export const isWeakPin = (p: string) =>
  !/^\d{4}$/.test(p) || /^(\d)\1{3}$/.test(p) || "0123456789".includes(p) || "9876543210".includes(p);

export const PAY_MODES = ["send", "pochi", "till", "paybill"] as const;
export type PayMode = (typeof PAY_MODES)[number];
/** `number` is +254… for send and pochi, the till or paybill digits otherwise. `account` is paybill only. */
export type Payee = { mode: PayMode; number: string; account: string; name: string };
export const METHODS: Record<PayMode, string> = { send: "Send", pochi: "Pochi", till: "Pay Till", paybill: "Pay Bill" };
export const byPhone = (mode: PayMode) => mode === "send" || mode === "pochi";

/** A clean payee from untrusted input, or why it is not one. */
export function parsePayee(mode: unknown, number: unknown, account: unknown, name: unknown): Payee | string {
  const m = PAY_MODES.find((x) => x === mode);
  if (!m) return "Pick how to pay";
  const raw = typeof number === "string" ? number : "";
  const acc = m === "paybill" && typeof account === "string" ? account.trim() : "";
  const clean = byPhone(m) ? normalizePhone("254", raw) : raw.replace(/\s/g, "");
  if (byPhone(m) && !(clean && /^\+254[17]/.test(clean))) return "Enter a Kenyan mobile number";
  if (!byPhone(m) && !/^\d{5,7}$/.test(clean!)) return `Enter the ${m} number (5 to 7 digits)`;
  if (m === "paybill" && (!acc || acc.length > 13)) return "Enter the account number";
  return { mode: m, number: clean!, account: acc, name: (typeof name === "string" && name.trim().slice(0, 40)) || "" };
}

/** The payee a past payment went to, from its stored "+254 …" or "Till 123456" text, or null. */
export function payeeOf(mode: PayMode, detail: string | null, account: string | null, name: string) {
  if (!detail) return null;
  const payee = parsePayee(mode, byPhone(mode) ? detail : detail.replace(/\D/g, ""), account, name);
  return typeof payee === "string" ? null : payee;
}

/** "+254 712 345 678", "Till 123456", "Paybill 888880" */
export const payeeDetail = (p: Payee) => (byPhone(p.mode) ? formatPhone(p.number) : `${p.mode === "till" ? "Till" : "Paybill"} ${p.number}`);

type Lock = { lockOn: boolean; mode: number; payees: string[] };
type Spender = { name: string; balance: number; min: number | null; lockOn: boolean; mode: number; payees: string[] };

/** True when the new settings let a locked card spend more than before, which needs the PIN. */
export function loosensLock(was: Lock, now: Lock) {
  if (!was.lockOn) return false;
  if (!now.lockOn) return true;
  return now.mode === 1 && (was.mode === 0 || now.payees.some((p) => !was.payees.includes(p)));
}

/** How a card stores an allowed payee: "send +254712345678", "till 123456", "paybill 888880 ACC 1". */
export const payeeKey = (p: Payee) => `${p.mode} ${p.number} ${p.account}`.trim();

/** The payee a stored entry stands for, or null (entries saved before this were free-text names). */
export function fromKey(key: string) {
  const [mode, number, ...account] = key.split(" ");
  const p = parsePayee(mode, number, account.join(" "), "");
  return typeof p !== "string" && payeeKey(p) === key ? p : null;
}

/** Why `card` can't pay `amount` to this person, till or paybill, or null. mode 0 = no spending, 1 = listed payees only. */
export function refuseSend(card: Spender, amount: number, to: Payee) {
  if (card.lockOn && card.mode === 0) return `${card.name} is locked`;
  const key = payeeKey(to).toLowerCase();
  // An old free-text entry that is a phone number still counts; an old name matches nothing.
  if (card.lockOn && !card.payees.some((p) => p.toLowerCase() === key || (byPhone(to.mode) && !fromKey(p) && normalizePhone("254", p) === to.number))) return `${card.name} only pays its listed payees`;
  if (amount > card.balance) return `Not enough money in ${card.name}`;
  if (card.min !== null && card.balance - amount < card.min) return `${card.name} must keep KES ${card.min.toLocaleString("en-KE")}`;
  return null;
}
