import { createHash, createPublicKey, verify } from "node:crypto";

// Flags byte of authenticatorData: user present (0x01) and user verified, i.e. biometric or screen lock (0x04).
const PRESENT_AND_VERIFIED = 0x05;

/**
 * Checks what the browser says about a WebAuthn ceremony: its type, this site's origin and rpId, and that the user was verified.
 * Returns the challenge it answers (the caller must check it was issued and unused), or null.
 */
export function readCeremony(clientData: Buffer, authData: Buffer, type: "webauthn.create" | "webauthn.get", host: string | null) {
  try {
    const c = JSON.parse(clientData.toString()) as { type: string; challenge: string; origin: string };
    const origin = new URL(c.origin);
    if (c.type !== type || origin.host !== host || authData.length < 37) return null;
    if (!authData.subarray(0, 32).equals(createHash("sha256").update(origin.hostname).digest())) return null;
    return (authData[32] & PRESENT_AND_VERIFIED) === PRESENT_AND_VERIFIED ? String(c.challenge) : null;
  } catch {
    return null;
  }
}

const key = (spki: Buffer) => createPublicKey({ key: spki, format: "der", type: "spki" });

/** ES256 and RS256, the two algorithms the client asks for. */
export function isPublicKey(spki: Buffer) {
  try {
    return ["ec", "rsa"].includes(key(spki).asymmetricKeyType ?? "");
  } catch {
    return false;
  }
}

export function signedBy(publicKey: Buffer, clientData: Buffer, authData: Buffer, signature: Buffer) {
  try {
    return verify("sha256", Buffer.concat([authData, createHash("sha256").update(clientData).digest()]), key(publicKey), signature);
  } catch {
    return false;
  }
}
