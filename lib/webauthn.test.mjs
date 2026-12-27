import assert from "node:assert";
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import { isPublicKey, readCeremony, signedBy } from "./webauthn.ts";

const sha = (b) => createHash("sha256").update(b).digest();
const client = (o = {}) => Buffer.from(JSON.stringify({ type: "webauthn.get", challenge: "abc", origin: "http://localhost:3000", ...o }));
const auth = (flags = 0x05, rp = "localhost") => Buffer.concat([sha(rp), Buffer.from([flags, 0, 0, 0, 0])]);
const read = (c, a) => readCeremony(c, a, "webauthn.get", "localhost:3000");

assert.equal(read(client(), auth()), "abc");
assert.equal(read(client({ type: "webauthn.create" }), auth()), null);
assert.equal(read(client({ origin: "https://evil.example" }), auth()), null);
assert.equal(read(client(), auth(0x05, "evil.example")), null);
assert.equal(read(client(), auth(0x01)), null); // touched, but not verified
assert.equal(read(Buffer.from("junk"), auth()), null);

for (const [type, opts] of [["ec", { namedCurve: "P-256" }], ["rsa", { modulusLength: 2048 }]]) {
  const { publicKey, privateKey } = generateKeyPairSync(type, opts);
  const spki = publicKey.export({ format: "der", type: "spki" });
  const sig = sign("sha256", Buffer.concat([auth(), sha(client())]), privateKey);
  assert.ok(isPublicKey(spki));
  assert.ok(signedBy(spki, client(), auth(), sig));
  assert.ok(!signedBy(spki, client({ challenge: "other" }), auth(), sig));
}
assert.ok(!isPublicKey(Buffer.from("junk")));
console.log("ok");
