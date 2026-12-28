// Which payments on the shared paybill are ours. Pure, so lib/paybill.test.mjs can load it with plain Node.

/** Every STK push carries this account name. settle() credits those, so polling must skip it. */
export const STK_ACCOUNT = "Wanyus App";

/** "wanyus salary" -> "salary", "Wanyus" -> "Wanyus". Null = another application's money. */
export function wanyusName(account: string) {
  const m = /^\s*wanyus[\s\-_.:/]*(.*?)\s*$/i.exec(account);
  return m && (m[1] || "Wanyus");
}

/** How many hours back to poll: 47 (Safaricom keeps 48), but never past `since`. 0 or less = nothing to poll yet. */
export const pullHours = (since: Date, now = Date.now()) => Math.min(47, (now - since.getTime()) / 3_600_000);

export type Deposit = { receipt: string; amount: number; account: string };

/** Our direct payments among the rows of a Pull Transactions answer. */
export function ourDeposits(rows: Record<string, unknown>[]): Deposit[] {
  return rows.flatMap((r) => {
    const account = String(r.billreference ?? "").trim();
    const name = wanyusName(account);
    if (!name || name.toLowerCase() === "app") return [];
    const receipt = String(r.transactionId ?? "");
    const amount = Math.floor(Number(r.amount)); // the app holds whole shillings
    // Only a customer paying in may add money; anything else (a reversal, a new type) is for a person to look at.
    if (!receipt || !(amount > 0) || !/^c2b/i.test(String(r.transactiontype))) {
      console.error("Paybill payment not credited:", receipt, r.transactiontype, r.amount);
      return [];
    }
    return [{ receipt, amount, account }];
  });
}
