# Going to production

State as of 26 Dec 2026. `npm run build` passes. Work through the blockers first: without them the app should not hold real money.

## 1. Blockers

- [ ] **Send OTP codes by SMS.** `app/api/auth/otp/route.ts` only writes the code to the server log, so no real user can sign up. Wire up an SMS provider (for example Africa's Talking) and delete the `console.log`, which would otherwise put live codes in your logs.
- [ ] **Replace sample screens** (list in section 7). Users must not see invented balances, payees or results next to real ones.
- [ ] **Licensing.** The app holds balances on users' behalf and moves money. Ask a lawyer what the Central Bank of Kenya requires (payment service provider rules) before launch.
- [ ] **Data protection.** You store phone numbers, ID numbers, dates of birth and KRA PINs. Check registration with the Office of the Data Protection Commissioner, and publish a privacy policy and terms.
- [ ] **Test a real payout end to end** in the Daraja sandbox: Send, Pochi, Till and Paybill, both success and failure. It has never completed here because the payout settings in `.env` are empty.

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

Changing `AUTH_SECRET` signs everyone out, and M-Pesa results for payments still pending will be rejected. Change it only when nothing is pending.

## 3. Database

```bash
npm run db:migrate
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
- [ ] Callback URLs must be public HTTPS.
- [ ] Keep the payout shortcode funded, and reconcile M-Pesa statements against the `transactions` table daily.
- [ ] Decide how you handle a payment stuck in `pending`. A Till or Paybill request that timed out has no M-Pesa id, so it cannot be checked automatically.

## 6. Security and operations

- [ ] Rate-limit sign-up, OTP and login by IP at your proxy. Today limits are per phone number only.
- [ ] Sessions last 7 days. A PIN change or "Sign out of all other devices" revokes older ones, but logging out on one device does not revoke a copied token. Auto-lock is off until the user turns it on.
- [ ] PINs are 4 digits, locked for 15 minutes after 5 misses. Consider a second factor for large payments or new schedules.
- [ ] Add security headers (CSP, HSTS, frame-ancestors) in `next.config.ts` or at the proxy.
- [ ] Collect server errors somewhere you will see them, especially `Daraja outcome unknown` and `Payout still pending`.
- [ ] Put the project under Git. This folder is not a repository yet.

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
