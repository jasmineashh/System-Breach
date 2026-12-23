import pg from "pg";
import {readFile} from "node:fs/promises";

export async function openDatabase(connectionString, tlsOptions) {
  const pool = new pg.Pool({
    connectionString,
    ...(tlsOptions ? {ssl: tlsOptions} : {}),
    max: 10, connectionTimeoutMillis: 5000, idleTimeoutMillis: 30000
  });
  pool.on("error", () => console.error("An idle PostgreSQL connection failed."));
  let client;
  try {
    client = await pool.connect();
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(450101)");
    await client.query(await readFile(new URL("./schema.sql", import.meta.url), "utf8"));
    await client.query("COMMIT");
    client.release();
    return pool;
  } catch {
    if (client) { try { await client.query("ROLLBACK"); } catch {} client.release(true); }
    await pool.end();
    throw new Error("Database connection or schema initialization failed. Check configuration and TLS.");
  }
}
