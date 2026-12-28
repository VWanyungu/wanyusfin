// Makes Supabase call /api/payouts/check every 5 minutes. Run it again after changing CRON_SECRET or the domain.
// Usage: npm run cron:setup   (reads STAGING_DATABASE_URL, or DATABASE_URL, plus CRON_SECRET and MPESA_CALLBACK_URL from .env)
// Not a migration: it needs pg_cron, pg_net and Vault, which a local Postgres does not have.
import pg from "pg";

const { STAGING_DATABASE_URL, DATABASE_URL, CRON_SECRET, MPESA_CALLBACK_URL } = process.env;
if (!CRON_SECRET) throw new Error("CRON_SECRET is not set");
const url = new URL("/api/payouts/check", MPESA_CALLBACK_URL).href;

const db = new pg.Client({ connectionString: STAGING_DATABASE_URL || DATABASE_URL });
await db.connect();
try {
  await db.query("BEGIN");
  await db.query("CREATE EXTENSION IF NOT EXISTS pg_cron");
  await db.query("CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions");
  // The secret stays encrypted in Vault; the job looks it up by name on each run.
  const [old] = (await db.query("SELECT id FROM vault.secrets WHERE name = 'cron_secret'")).rows;
  if (old) await db.query("SELECT vault.update_secret($1, $2)", [old.id, CRON_SECRET]);
  else await db.query("SELECT vault.create_secret($1, 'cron_secret')", [CRON_SECRET]);
  // Scheduling under an existing name replaces that job.
  await db.query("SELECT cron.schedule('payouts-check', '*/5 * * * *', $1)", [
    `SELECT net.http_get(url := ${pg.escapeLiteral(url)}, timeout_milliseconds := 60000,
       headers := jsonb_build_object('Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'cron_secret')))`,
  ]);
  await db.query("COMMIT");
  console.log(`Calling ${url} every 5 minutes`);
} catch (e) {
  await db.query("ROLLBACK");
  throw e;
} finally {
  await db.end();
}
