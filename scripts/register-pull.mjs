// One time per paybill: lets us list its payments (Pull Transactions). It does not touch the callback URLs other applications use.
// Usage: npm run mpesa:register-pull -- 2547XXXXXXXX   (the number in the paybill's KYC details on the M-PESA org portal)
const { MPESA_BASE_URL: base, MPESA_CONSUMER_KEY: key, MPESA_CONSUMER_SECRET: secret, MPESA_SHORTCODE: ShortCode, MPESA_CALLBACK_URL: callback } = process.env;
const NominatedNumber = process.argv[2] ?? "";
if (!/^254[17]\d{8}$/.test(NominatedNumber)) throw new Error("Give the paybill's nominated number as 2547XXXXXXXX");

const auth = await fetch(`${base}/oauth/v1/generate?grant_type=client_credentials`, { headers: { Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString("base64")}` } });
if (!auth.ok) throw new Error(`M-Pesa sign-in failed (${auth.status})`);
const { access_token } = await auth.json();
const res = await fetch(`${base}/pulltransactions/v1/register`, {
  method: "POST",
  headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" },
  // Daraja requires a callback URL, but we only ever poll.
  body: JSON.stringify({ ShortCode, RequestType: "Pull", NominatedNumber, CallBackURL: new URL("/", callback).href }),
});
console.log(res.status, await res.text());
