// Applies db/migrations/*.sql in filename order, each in its own transaction, once.
// Usage: npm run db:migrate   (reads DATABASE_URL, or the PG* variables, from .env)
import { readdirSync, readFileSync } from "node:fs";
import pg from "pg";

const dir = new URL("./migrations/", import.meta.url);
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();

try {
  await db.query("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
  const done = new Set((await db.query("SELECT name FROM schema_migrations")).rows.map((r) => r.name));

  for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(file)) continue;
    try {
      await db.query("BEGIN");
      await db.query(readFileSync(new URL(file, dir), "utf8"));
      await db.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
      await db.query("COMMIT");
      console.log(`applied ${file}`);
    } catch (e) {
      await db.query("ROLLBACK");
      throw new Error(`${file} failed: ${e.message}`);
    }
  }
  console.log("migrations up to date");
} finally {
  await db.end();
}
