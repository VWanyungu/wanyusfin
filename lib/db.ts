import pg from "pg";

// bigint columns hold epoch milliseconds, which fit in a JS number; pg returns them as strings otherwise.
pg.types.setTypeParser(20, Number);

// Reuse one pool across dev hot reloads. With no DATABASE_URL, pg falls back to the PG* variables.
const g = globalThis as unknown as { pool?: pg.Pool };
const pool = (g.pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL }));

export async function q<T extends pg.QueryResultRow = pg.QueryResultRow>(text: string, params?: unknown[]) {
  return (await pool.query<T>(text, params)).rows;
}

/** Run fn in one transaction; it commits when fn returns and rolls back if fn throws. */
export async function tx<T>(fn: (c: pg.PoolClient) => Promise<T>) {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const out = await fn(c);
    await c.query("COMMIT");
    return out;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}

/** True when e is a Postgres unique-constraint violation. */
export const isDuplicate = (e: unknown) => (e as { code?: string })?.code === "23505";
