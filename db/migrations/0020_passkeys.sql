-- WebAuthn credentials for "Face or fingerprint" sign-in. Only the public key is stored.
CREATE TABLE passkeys (
  id         text PRIMARY KEY,               -- credential id, base64url
  user_id    text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  public_key text NOT NULL,                  -- SPKI DER, base64url
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Single-use. user_id set = the PIN was checked, good for registering; null = good for signing in.
CREATE TABLE passkey_challenges (
  challenge text PRIMARY KEY,
  user_id   text REFERENCES users(id) ON DELETE CASCADE,
  expires   bigint NOT NULL
);
