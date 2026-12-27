import { q } from "./db";
import { checkSecret } from "./store";

const MAX_FAILS = 5;
const LOCK_MS = 15 * 60_000;

export type PinUser = { id: string; pin_hash: string | null; locked_until: number };

/** null when the PIN is right. Otherwise counts the miss and says why it was refused. */
export async function checkPin(user: PinUser | undefined, pin: string, wrong: string) {
  if (user && user.locked_until > Date.now()) return { error: `Too many attempts. Try again in ${Math.ceil((user.locked_until - Date.now()) / 60_000)} min.`, status: 429 };
  if (!user?.pin_hash || !/^\d{4}$/.test(pin) || !checkSecret(pin, user.pin_hash)) {
    // One atomic statement, so parallel guesses can't dodge the counter. The Nth miss locks and resets the count.
    if (user) {
      await q(
        "UPDATE users SET failed = CASE WHEN failed + 1 >= $2 THEN 0 ELSE failed + 1 END, locked_until = CASE WHEN failed + 1 >= $2 THEN $3::bigint ELSE locked_until END WHERE id = $1",
        [user.id, MAX_FAILS, Date.now() + LOCK_MS],
      );
    }
    return { error: wrong, status: 401 };
  }
  await q("UPDATE users SET failed = 0 WHERE id = $1", [user.id]);
  return null;
}
