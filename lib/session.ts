import { createHmac, timingSafeEqual } from "node:crypto";

export const COOKIE = "wf_session";
const TTL = 60 * 60 * 24 * 7;

/** "pin" = phone verified, PIN not created yet. "full" = can use the app. */
export type Session = { uid: string; stage: "pin" | "full"; exp: number };

function secret() {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  if (process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET is required in production");
  return "dev-only-secret-change-me";
}

export const sign = (body: string) => createHmac("sha256", secret()).update(body).digest("base64url");

export function createSession(uid: string, stage: Session["stage"]) {
  const body = Buffer.from(JSON.stringify({ uid, stage, exp: Math.floor(Date.now() / 1000) + TTL })).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function readSession(token?: string): Session | null {
  const [body, sig] = token?.split(".") ?? [];
  if (!body || !sig) return null;
  const want = Buffer.from(sign(body));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const s = JSON.parse(Buffer.from(body, "base64url").toString()) as Session;
    return s.exp > Date.now() / 1000 ? s : null;
  } catch {
    return null;
  }
}

/** When the session was made, epoch seconds. */
export const issuedAt = (s: Session) => s.exp - TTL;

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: TTL,
};
