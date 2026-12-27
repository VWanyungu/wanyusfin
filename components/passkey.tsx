"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { PinDots, typeDigit, useDigits } from "./auth";
import { toast } from "./toast";
import { Keypad } from "./ui";

// This device's passkey, and whose it is. The private key never leaves the device's secure hardware.
const KEY = "wf_passkey";
const changed = "wf-passkey";
type Stored = { id: string; phone: string };

const subscribe = (f: () => void) => {
  addEventListener(changed, f);
  return () => removeEventListener(changed, f);
};
const read = () => localStorage.getItem(KEY);
export function useStoredPasskey(): Stored | null {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  return raw ? (JSON.parse(raw) as Stored) : null;
}
export const passkeyId = () => (JSON.parse(read() ?? "null") as Stored | null)?.id;
function store(v: Stored | null) {
  if (v) localStorage.setItem(KEY, JSON.stringify(v));
  else localStorage.removeItem(KEY);
  dispatchEvent(new Event(changed));
}

/** null while checking. False on devices with no fingerprint, face or screen lock the browser can use. */
export function useBiometricsAvailable() {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    Promise.resolve(window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable() ?? false).then(setOk, () => setOk(false));
  }, []);
  return ok;
}

const b64 = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function send(method: string, url: string, body: object) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const data = await res?.json().catch(() => null);
  return { ok: !!res?.ok, status: res?.status, data, error: (data?.error as string) ?? "Something went wrong. Try again." };
}

/** Checks the PIN, then asks the device for a new passkey. True once biometrics is on. */
async function enable(pin: string) {
  const start = await send("POST", "/api/auth/passkey/challenge", { pin });
  if (!start.ok) return toast(start.error, "error"), false;
  const { challenge, user } = start.data as { challenge: string; user: { id: string; phone: string; name: string | null } };
  const cred = (await navigator.credentials
    .create({
      publicKey: {
        challenge: bytes(challenge),
        rp: { name: "Wanyus FinApp" },
        user: { id: new TextEncoder().encode(user.id), name: user.phone, displayName: user.name ?? user.phone },
        pubKeyCredParams: [
          { type: "public-key", alg: -7 },
          { type: "public-key", alg: -257 },
        ],
        authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "preferred" },
      },
    })
    .catch(() => null)) as PublicKeyCredential | null;
  if (!cred) return toast("Biometrics was not set up", "error"), false;
  const r = cred.response as AuthenticatorAttestationResponse;
  const publicKey = r.getPublicKey();
  if (!publicKey) return toast("This device cannot use biometrics here", "error"), false;
  const saved = await send("POST", "/api/auth/passkey", { id: cred.id, publicKey: b64(publicKey), clientData: b64(r.clientDataJSON), authData: b64(r.getAuthenticatorData()) });
  if (!saved.ok) return toast(saved.error, "error"), false;
  store({ id: cred.id, phone: user.phone });
  toast("Biometrics turned on");
  return true;
}

export async function disable() {
  const r = await send("DELETE", "/api/auth/passkey", { id: passkeyId() });
  if (!r.ok) return toast(r.error, "error");
  store(null);
}

/** Prompts for the fingerprint or face. True once signed in; cancelling is silent. */
export async function signInWithPasskey() {
  const id = passkeyId();
  if (!id) return false;
  const start = await send("POST", "/api/auth/passkey/challenge", {});
  if (!start.ok) return toast(start.error, "error"), false;
  const cred = (await navigator.credentials
    .get({ publicKey: { challenge: bytes(start.data.challenge), allowCredentials: [{ type: "public-key", id: bytes(id) }], userVerification: "required" } })
    .catch(() => null)) as PublicKeyCredential | null;
  if (!cred) return false;
  const r = cred.response as AuthenticatorAssertionResponse;
  const res = await send("POST", "/api/auth/passkey/login", { id: cred.id, clientData: b64(r.clientDataJSON), authData: b64(r.authenticatorData), signature: b64(r.signature) });
  if (res.status === 410) store(null);
  if (!res.ok) toast(res.error, "error");
  return res.ok;
}

/** PIN keypad that turns biometrics on. */
export function EnrollPin({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const press = (k: string) => {
    if (busy) return;
    const next = typeDigit(4)(pin, k);
    setPin(next);
    if (next.length < 4) return;
    setBusy(true);
    enable(next).then((ok) => {
      if (ok) return onDone();
      setPin("");
      setBusy(false);
    });
  };
  useDigits(press);
  return (
    <div className="flex flex-col gap-3" aria-busy={busy}>
      <p className="text-center text-[14px]/[18px] font-semibold text-fg">Enter your PIN to turn this on</p>
      <PinDots n={pin.length} className={busy ? "animate-pulse" : ""} />
      <Keypad onKey={press} />
      <button type="button" disabled={busy} onClick={onCancel} className="self-center px-6 py-2 text-[14px]/[18px] font-semibold text-sage disabled:opacity-50">
        Cancel
      </button>
    </div>
  );
}
