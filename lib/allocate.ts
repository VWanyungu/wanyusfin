// Pure split rules, shared by the split screens, lib/deposit.ts and lib/allocate.test.mjs. Keep it free of imports.

const WEIGHTS: Record<string, number> = { rent: 40, food: 20, transport: 10, savings: 20, emergency: 10 };

/** Recommended percent per card, in order; adds up to 100. Cards without a starter name weigh 10. */
export function recommend(names: string[]) {
  const weights = names.map((n) => WEIGHTS[n.trim().toLowerCase()] ?? 10);
  const sum = weights.reduce((a, b) => a + b, 0);
  const pcts = weights.map((w) => Math.floor((w * 100) / sum));
  if (pcts.length) pcts[0] += 100 - pcts.reduce((a, b) => a + b, 0);
  return pcts;
}

/** A split can only be undone while every card still holds what it received. */
export const canUndo = (moves: Record<string, number>, balances: Record<string, number>) => Object.entries(moves).every(([id, amount]) => (balances[id] ?? 0) >= amount);

export type Rule ={ name: string; paused: boolean; shares: Record<string, number> };

/** KES per card for a deposit, plus what stays Unallocated. The active rule named like `account` (any case) decides. */
export function allocate(amount: number, account: string, rules: Rule[], cardIds: string[]) {
  const name = account.trim().toLowerCase();
  const rule = rules.find((r) => !r.paused && r.name.toLowerCase() === name);
  const parts = rule ? cardIds.map((id) => ({ id, amount: Math.floor((amount * (rule.shares[id] ?? 0)) / 100) })).filter((p) => p.amount > 0) : [];
  return { parts, unallocated: amount - parts.reduce((a, p) => a + p.amount, 0) };
}
