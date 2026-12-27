// Inserts the local-dev account, its starter cards and some activity. Safe to re-run: existing rows are left alone.
// Usage: npm run db:seed   (run db:migrate first)
import pg from "pg";
import { SEED, hashSecret } from "../lib/store.ts";

// Demo cards for the local-dev account only; real users pick theirs on the starter cards screen.
const CARDS = [
  ["rent", "Rent", "Monthly house rent, paid to landlord", 0, 0, 15000, "4821", 20000, true, 1, ["paybill 888880 RENT"]],
  ["food", "Food", "", 1, 1, 8200, "7730", null, false, 0, []],
  ["transport", "Transport", "", 2, 2, 3100, "1095", null, false, 0, []],
  ["savings", "Savings", "", 4, 3, 20000, "5562", null, false, 0, []],
  ["emergency", "Emergency", "", 3, 4, 42000, "9034", null, true, 0, []],
];

// One activity row. Amounts are KES: negative = out. `at` is a Nairobi clock time, `days` how many days ago.
const T = (days, at, title, kind, amount, o = {}) => [
  title, kind, o.status ?? "completed", o.method ?? null, o.card ?? null, o.category ?? null, amount, o.fee ?? 0,
  o.cp ?? null, o.acct ?? null, o.acctd ?? null, o.ref ?? null, o.note ?? null, days, at,
];

// Nairobi's calendar date today, so the monthly history lands in whole calendar months.
const [Y, M, D] = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" }).split("-").map(Number);
const daysAgo = (monthsBack, day) => Math.round((Date.UTC(Y, M - 1, D) - Date.UTC(Y, M - 1 - monthsBack, day)) / 864e5);

const RECENT = [
  T(0, "11:14", "KPLC Prepaid", "out", -9027, { method: "Pay Bill", card: "rent", category: "Utilities", fee: 27, cp: "Paybill 888880", acct: "1234567", acctd: "KPLC – meter 1234567", ref: "SLK4X9Q2T1" }),
  T(0, "09:02", "Acme Ltd", "in", 50000, { method: "Salary", category: "Income", ref: "SLK4X9P7A2" }),
  T(0, "09:02", "Salary split", "split", 50000, { method: "5 cards · Auto", category: "Transfer" }),
  T(0, "08:20", "Mama", "out", -3027, { method: "Send", card: "food", category: "Family", fee: 27, status: "pending" }),
  T(1, "18:41", "Naivas", "out", -2340, { method: "Pay Till", card: "food", category: "Groceries", cp: "Till 123456", ref: "SLK3A8B1C9" }),
  T(1, "12:05", "Rent → Food", "between", 2000, { method: "Between cards", category: "Transfer" }),
  T(1, "10:15", "Landlord rent", "out", -15000, { method: "Pay Bill", card: "rent", category: "Rent" }),
  T(1, "08:30", "M-Pesa top up", "in", 5000, { card: "savings", category: "Top up", ref: "SLK3A1D4E5" }),
  T(1, "07:55", "Java House", "out", -480, { method: "Pay Till", card: "transport", category: "Eating out" }),
  T(20, "09:00", "Acme Ltd", "in", 80000, { method: "Salary", category: "Income" }),
  T(23, "19:10", "KPLC tokens", "out", -1200, { method: "Pay Bill", card: "rent", category: "Utilities" }),
  T(24, "14:30", "Mama", "out", -3000, { method: "Send", card: "food", category: "Family" }),
  T(25, "18:20", "Quickmart", "out", -1850, { method: "Pay Till", card: "food", category: "Groceries" }),
  T(26, "08:05", "Uber", "out", -640, { method: "Pay Till", card: "transport", category: "Transport" }),
  T(27, "21:00", "Airtime top-up", "out", -500, { method: "Pay Bill", card: "food", category: "Airtime" }),
  T(29, "13:15", "Java House", "out", -980, { method: "Pay Till", card: "food", category: "Eating out" }),
  T(31, "10:00", "Emergency top-up", "in", 5000, { card: "emergency", category: "Top up" }),
  T(33, "16:45", "Zuku internet", "out", -3500, { method: "Pay Bill", card: "rent", category: "Utilities" }),
];

// Five earlier months of salary, rent and everyday spending, for the Insights chart.
const HISTORY = [1, 2, 3, 4, 5].flatMap((k) => [
  T(daysAgo(k, 1), "09:00", "Acme Ltd", "in", 80000, { method: "Salary", category: "Income" }),
  T(daysAgo(k, 2), "10:00", "Landlord rent", "out", -15000, { method: "Pay Bill", card: "rent", category: "Rent" }),
  T(daysAgo(k, 8), "18:00", "Naivas", "out", -(9000 + k * 1100), { method: "Pay Till", card: "food", category: "Groceries" }),
  T(daysAgo(k, 12), "08:00", "Matatu fares", "out", -(4000 + k * 450), { method: "Pay Till", card: "transport", category: "Transport" }),
]);

if (process.env.NODE_ENV === "production") throw new Error("Refusing to seed a production database");

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();

try {
  await db.query("BEGIN");
  await db.query(
    "INSERT INTO users (id, phone, name, pin_hash, account_number) VALUES ('u_seed', $1, $2, $3, '1289440585') ON CONFLICT (id) DO UPDATE SET account_number = EXCLUDED.account_number",
    [SEED.phone, SEED.name, hashSecret(SEED.pin)],
  );
  for (const c of CARDS) {
    await db.query(
      "INSERT INTO cards (user_id, id, name, purpose, icon, color, balance, last4, min, lock_on, mode, payees) VALUES ('u_seed', $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) ON CONFLICT DO NOTHING",
      c,
    );
  }
  if (!(await db.query("SELECT 1 FROM transactions WHERE user_id = 'u_seed' LIMIT 1")).rowCount) {
    for (const t of [...HISTORY, ...RECENT]) {
      await db.query(
        `INSERT INTO transactions (user_id, title, kind, status, method, card_id, category, amount, fee, counterparty_detail, account, account_detail, reference, note, created_at)
         VALUES ('u_seed', $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13,
                 (date_trunc('day', now() AT TIME ZONE 'Africa/Nairobi') - make_interval(days => $14) + $15::time) AT TIME ZONE 'Africa/Nairobi')`,
        t,
      );
    }
  }
  if (!(await db.query("SELECT 1 FROM statement_exports WHERE user_id = 'u_seed' LIMIT 1")).rowCount) {
    await db.query(
      `INSERT INTO statement_exports (user_id, label, format, tx_count, created_at) VALUES
         ('u_seed', 'Nov 2026 · All cards', 'PDF', 41, now() - interval '20 days'),
         ('u_seed', 'Q3 2026 · Rent', 'CSV', 96, now() - interval '60 days')`,
    );
  }
  await db.query("COMMIT");
  console.log(`seeded ${SEED.phone} with ${CARDS.length} cards`);
} catch (e) {
  await db.query("ROLLBACK");
  throw e;
} finally {
  await db.end();
}
