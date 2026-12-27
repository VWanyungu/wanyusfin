import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

// Kept free of the database import: db/seed.mjs loads this file with plain Node.

/** Local-dev account, created by `npm run db:seed`. */
export const SEED = { phone: "+254712345678", name: "Jane Wanjiku", pin: "4829" };

export type Card = {
  id: string;
  uid: string;
  name: string;
  purpose: string;
  icon: number;
  color: number;
  balance: number;
  last4: string;
  min: number | null;
  lockOn: boolean;
  mode: number;
  payees: string[];
  status: "active" | "archived";
};

export const hashSecret = (s: string) => {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${scryptSync(s, salt, 32).toString("hex")}`;
};

export function checkSecret(s: string, stored: string) {
  const [salt, hash] = stored.split(":");
  const got = scryptSync(s, Buffer.from(salt, "hex"), 32);
  return timingSafeEqual(got, Buffer.from(hash, "hex"));
}

export const hashOtp = (phone: string, code: string) => createHash("sha256").update(`${phone}:${code}`).digest("hex");
