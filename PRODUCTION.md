# Going to production

State as of 28 Dec 2026. The app is live on Vercel with a Supabase database. Work through the blockers first: without them the app should not hold other people's money.

- Releasing a change, or setting up from scratch: section 9
- Something is failing: section 10
- What is proven and what is not: section 11

## 1. Blockers

- [ ] **Send OTP codes by SMS.** `app/api/auth/otp/route.ts` only writes the code to the server log, so no real user can sign up. Wire up an SMS provider (for example Africa's Talking) and delete the `console.log`, which would otherwise put live codes in your logs.
- [ ] **Replace sample screens** (list in section 7). Users must not see invented balances, payees or results next to real ones.
- [ ] **Licensing.** The app holds balances on users' behalf and moves money. Ask a lawyer what the Central Bank of Kenya requires (payment service provider rules) before launch.
- [ ] **Data protection.** You store phone numbers, ID numbers, dates of birth and KRA PINs. Check registration with the Office of the Data Protection Commissioner, and publish a privacy policy and terms.
- [ ] **Test a real payout end to end**: Send, Pochi, Till and Paybill, both success and failure. None has completed yet; see section 11.

## 2. Environment variables

Set these in your host's secret store. `.env.example` lists them all. Never commit `.env`.

| Variable | Production value |
|---|---|
| `DATABASE_URL` | Managed Postgres, with TLS (`?sslmode=require` or what your provider gives) |
| `AUTH_SECRET` | `openssl rand -hex 32`. Required: the app refuses to run without it |
| `CRON_SECRET` | `openssl rand -hex 32`. Required: without it scheduled payments never run |
| `MPESA_BASE_URL` | `https://api.safaricom.co.ke` |
| `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_PASSKEY`, `MPESA_SHORTCODE` | From your live Daraja app |
| `MPESA_CALLBACK_URL` | `https://<domain>/api/mpesa/callback` |
| `MPESA_PAYBILL` | The paybill shown to users |
| `MPESA_INITIATOR`, `MPESA_SECURITY_CREDENTIAL`, `MPESA_PAYOUT_SHORTCODE` | Payout initiator. Encrypt its password with the **production** certificate |
| `MPESA_PAYOUT_CALLBACK_URL` | `https://<domain>/api/payouts/result` |

On Vercel, tick **Production** for each one, paste values without quotes or spaces, and **redeploy**: a running deployment never picks up a changed variable.

Changing `AUTH_SECRET` signs everyone out, and M-Pesa results for payments still pending will be rejected. Change it only when nothing is pending.

## 3. Database

```bash
npm run db:migrate
```

This uses `DATABASE_URL` from `.env`. Keep that pointing at your local database, so `npm run dev` never touches real balances, and keep the live address in `.env` as `STAGING_DATABASE_URL`. Despite the name, that is the live one. To migrate it:

```bash
DATABASE_URL="$(node --env-file=.env -p process.env.STAGING_DATABASE_URL)" npm run db:migrate
```

- [ ] Run it on every deploy, before the new code serves traffic.
- [ ] Never run `npm run db:seed` against production. It creates an account with a published PIN and only refuses when `NODE_ENV=production`.
- [ ] Turn on automated backups with point-in-time recovery, and test a restore once.

## 4. Cron (scheduled payments)

Nothing inside the app runs payments on a timer. A scheduler must call:

```bash
curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://<domain>/api/payouts/check
```

It credits payments made straight to the paybill, pays what is due, then asks M-Pesa about stuck payouts, and answers `{"deposits": n, "paid": n, "checked": n}`. `"deposits": null` means the paybill could not be read: see the log.

Supabase makes the call every 5 minutes, using pg_cron. To set it up, or after changing `CRON_SECRET` or the domain:

```bash
npm run cron:setup
```

`CRON_SECRET` must be the same in `.env` and on Vercel, or every call gets a 401. Recent answers: `SELECT created, status_code, content, error_msg FROM net._http_response ORDER BY id DESC LIMIT 5`. To stop it: `SELECT cron.unschedule('payouts-check')`.

- Payments due today go out on the first run after midnight Nairobi time.
- One run pays at most 100 schedules, one after another. More wait for the next run. Watch your host's request timeout.
- A payment is claimed before it is sent, so two runs cannot pay it twice. A crash between the two skips that one payment.
- [ ] Alert when the call stops succeeding. Silence means nobody's bills are being paid.

To try it locally, set `CRON_SECRET` in `.env` and call `http://localhost:3000/api/payouts/check` the same way.

## 5. M-Pesa go-live

- [ ] Complete Daraja's Go Live process and get B2C, B2Pochi, B2B and Transaction Status enabled on the payout shortcode.
- [ ] The payout shortcode must belong to the same Daraja app as `MPESA_CONSUMER_KEY`, and its initiator needs the Org Business Pay Bill and Buy Goods API roles.
- [ ] **Direct paybill deposits.** The paybill is shared with other applications, so do not register C2B callback URLs for it: that is one set per paybill and could cut theirs off. The app polls the Pull Transactions API instead and credits only account names starting with "Wanyus". Register once with `npm run mpesa:register-pull -- 2547XXXXXXXX` (the paybill's nominated number).
- [ ] Run `npm run db:migrate` before deploying. Polling credits only payments made from 5 minutes after its first run, so STK top-ups sent under the old account names are not credited twice. Add earlier direct payments by hand. The cutoff is `paybill_polling.since`.
- [ ] Polling reaches back 48 hours. If cron is down longer, add the missed payments by hand.
- [ ] The account name does not say which user paid. With more than one user, deposits wait in `paybill_deposits` with no `user_id`; set it and the next poll credits them.
- [ ] `MPESA_PAYOUT_SHORTCODE` is your own number, the one money leaves; there is no separate "B2B shortcode". The initiator and its security credential must be created on that same shortcode.
- [ ] Payouts leave the shortcode's **working** account, but customers pay into its **utility** account. Move money across in the [M-PESA organisation portal](https://org.ke.m-pesa.com). On a shared paybill, that money may belong to other applications too.
- [ ] Callback URLs must be public HTTPS.
- [ ] Keep the payout shortcode funded, and reconcile M-Pesa statements against the `transactions` table daily.
- [ ] Decide how you handle a payment stuck in `pending`. A Till or Paybill request that timed out has no M-Pesa id, so it cannot be checked automatically.

## 6. Security and operations

- [ ] Rate-limit sign-up, OTP and login by IP at your proxy. Today limits are per phone number only.
- [ ] Sessions last 7 days. A PIN change or "Sign out of all other devices" revokes older ones, but logging out on one device does not revoke a copied token. Auto-lock is off until the user turns it on.
- [ ] PINs are 4 digits, locked for 15 minutes after 5 misses. Consider a second factor for large payments or new schedules.
- [ ] Add security headers (CSP, HSTS, frame-ancestors) in `next.config.ts` or at the proxy.
- [ ] Collect server errors somewhere you will see them, especially `Daraja outcome unknown` and `Payout still pending`.

## 7. Screens that still show sample data

Found by looking for pages that read no data. Click through each before launch.

- `/pay`: Favorites and Recent
- `/pay/payees`, `/pay/split`, `/pay/success`, `/pay/failed`, `/pay/pending`, `/pay/short`, `/pay/source`, `/pay/till/scan`
- `/rules`, `/rules/edit`, `/split-result`, `/history`
- `/incoming`, `/incoming/notification`
- `/add-money/card`, `/wallet/savings/move-out`
- Settings: face or fingerprint, push/SMS/email delivery, support contacts and the terms and privacy pages are marked not available
- `/biometrics`

## 8. Not built

- Notifications (bills due, money received, splits, failed payments) show only inside the app, live over SSE (`/api/notifications/stream`). There is no SMS or push, so a user who does not open the app will not see them.
- The stream polls the database every 5 seconds per open tab, and the host must allow long responses (5 minutes).
- On `/settings/notifications`, the Money received, Split completed and Bill due switches work. Quiet hours is saved per device. Push, SMS and Email are not built.

## 9. Release steps

### Every release

1. Run the checks:
   ```bash
   for t in lib/*.test.mjs; do node "$t" || break; done && npx tsc --noEmit && npm run lint && npm run build
   ```
2. If `db/migrations` has new files, migrate the live database (section 3) **before** pushing to `main`: assume that a push deploys. On 28 Dec 2026 code went live before its migration, and every paybill check failed until it was run.
3. Push to `main`, and wait for the Vercel deployment to say Ready.
4. Call the live app. Expect `{"deposits":0,"paid":0,"checked":0}` or higher numbers. This is the real job, so it also sends any scheduled payment that is due.
   ```bash
   node --env-file=.env -e 'fetch(new URL("/api/payouts/check", process.env.MPESA_CALLBACK_URL), { headers: { Authorization: "Bearer " + process.env.CRON_SECRET } }).then(async (r) => console.log(r.status, await r.text()))'
   ```

### First time, or a new domain, database or paybill

Do these in order, after filling in section 2 on Vercel and in `.env`:

1. Migrate the live database (section 3), then deploy.
2. Run `npm run cron:setup` (section 4). It uses `STAGING_DATABASE_URL`, or `DATABASE_URL` if that is not set.
3. Register the paybill for polling, once per paybill. Use the phone number in its KYC details on the organisation portal: start with 254, no `+` or spaces. Type the real number; the X's are a placeholder. Code `1000` is success, `1001` means it was already registered.
   ```
   npm run mpesa:register-pull -- 2547XXXXXXXX
   ```
4. Create the split rules. A rule must match the account name people type: "Wanyus salary" and "salary" both match a payment to "wanyus salary", but "Wanyus salar" does not. Unmatched money goes to Unallocated.
5. At least 5 minutes after the first poll, send a small payment to the paybill as "wanyus salary" and check that it appears on Home.
6. Make one small payment each by Send, Pochi, Till and Paybill.

## 10. Troubleshooting

Look in the Vercel logs first. The quoted texts below are what to search for.

| What you see | Cause and fix |
|---|---|
| The check answers 401 | `CRON_SECRET` on Vercel is missing, different, not ticked for Production, or not redeployed yet |
| `"deposits": null` | Search the log for `Paybill poll failed` |
| `relation "…" does not exist` | A migration has not been run on the live database, or `DATABASE_URL` on Vercel is another database |
| `"deposits": 0` after a real payment, or `No records found or Organization Name not available` when asking Safaricom by hand | Safaricom lists nothing. Is the paybill registered? Is the payment newer than `paybill_polling.since`? If both, wait, then write to apisupport@safaricom.co.ke with the paybill number and M-Pesa receipt |
| `Kindly use your own ShortCode` | The shortcode does not belong to the Daraja app whose keys you use |
| `Invalid Access Token` | `MPESA_BASE_URL` and the consumer key and secret do not go together (sandbox and live mixed), or the app lacks that API product |
| "Payouts are not set up on this server: …" | A payout variable is missing on Vercel. The message names it |
| "M-Pesa refused: …" on a payment | Safaricom's own reason; the full answer is logged as `Daraja refused`. The money has been returned to the card |
| Why did an earlier payment fail, or why is it stuck? | Open it in Activity, or read `transactions.problem`. Failures from before migration 0024 have no reason saved: search the log for `Payout failed` |
| `paybill deposits have no user` | More than one user exists. Set `paybill_deposits.user_id`, and the next poll credits it |
| `Error in the HTTP2 framing layer` in `net._http_response` | Supabase could not finish its call to Vercel. The next run catches up |

What the scheduler and the deposits look like (Supabase SQL editor):

```sql
SELECT created, status_code, content, error_msg FROM net._http_response ORDER BY id DESC LIMIT 10;
SELECT start_time, status, return_message FROM cron.job_run_details ORDER BY start_time DESC LIMIT 10;
SELECT * FROM paybill_deposits ORDER BY created_at DESC LIMIT 10;
SELECT since FROM paybill_polling;
```

`succeeded` in `cron.job_run_details` only means that the request was sent. `net._http_response` has the answer, and keeps it for a few hours.

## 11. State on 28 Dec 2026, 12:00 Nairobi

Update this section as things are proven.

- [x] STK top-ups work.
- [x] Migrations up to 0024 are on the live database.
- [x] The 5-minute call reaches the live app and gets a 200. 2 of the first 4 scheduled runs failed with the HTTP2 error above: watch whether it continues.
- [x] The paybill is registered for polling (code 1000).
- [ ] **A direct deposit has never been credited.** Minutes after registration, Safaricom still listed no payments, not even that morning's STK top-up. How we read its list follows a [third-party copy of the docs](https://github.com/JacksCodeVault/mpesa-daraja-mcp/tree/main/daraja_docs_v3/docs) and has not met a real answer.
- [ ] Direct payments made before 28 Dec 2026, 11:52:48 are not credited by polling. Add them by hand.
- [ ] **Till and Paybill payouts have never succeeded.** Two till payments were refused on submission. Main suspect: Safaricom's polling API says the payout shortcode is not this Daraja app's own.
- [ ] The live split rule is still named "Wanyus salar". Rename it to "Wanyus salary".
- [ ] The local `.env` has the live database as `DATABASE_URL`. Move it to `STAGING_DATABASE_URL` and point `DATABASE_URL` at the local one.
