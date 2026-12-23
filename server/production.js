import {readFileSync} from "node:fs";
import {createSecureContext} from "node:tls";
import {X509Certificate} from "node:crypto";

export function readRuntimeConfig(env = process.env) {
  const production = env.NODE_ENV === "production";
  const host = env.HOST || "127.0.0.1";
  if (!(production ? ["127.0.0.1"] : ["127.0.0.1", "localhost", "::1"]).includes(host)) {
    throw new Error("Node must bind to a loopback address; production uses 127.0.0.1.");
  }
  const port = Number(env.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT.");
  const origin = env.CLIENT_ORIGIN || (production ? "" : "http://localhost:5173");
  const databaseUrl = env.DATABASE_URL || "";
  const bucket = env.SB_ARCHIVE_BUCKET || "";
  if (!production) return {production, host, port, origin, databaseUrl, bucket, dbTls: undefined};

  let publicUrl;
  try { publicUrl = new URL(origin); } catch { throw new Error("CLIENT_ORIGIN must be an exact HTTPS origin."); }
  if (publicUrl.protocol !== "https:" || publicUrl.origin !== origin || publicUrl.username || publicUrl.password) {
    throw new Error("CLIENT_ORIGIN must be an exact HTTPS origin (no path or trailing slash).");
  }
  let dbUrl;
  try { dbUrl = new URL(databaseUrl); } catch { throw new Error("Production requires a PostgreSQL DATABASE_URL."); }
  if (!["postgres:", "postgresql:"].includes(dbUrl.protocol) || !dbUrl.hostname ||
      !dbUrl.username || !dbUrl.password || dbUrl.pathname.length < 2 || dbUrl.search || dbUrl.hash) {
    throw new Error("Production DATABASE_URL must contain credentials and database name, without query or fragment.");
  }
  if (!env.RDS_CA_FILE) throw new Error("RDS_CA_FILE is required in production.");
  if (env.NODE_TLS_REJECT_UNAUTHORIZED === "0") throw new Error("TLS verification must not be disabled.");
  let ca;
  try {
    ca = readFileSync(env.RDS_CA_FILE, "utf8");
    const firstCertificate = ca.match(/-----BEGIN CERTIFICATE-----[\s\S]+?-----END CERTIFICATE-----/)?.[0];
    if (!firstCertificate) throw new Error("Missing certificate.");
    new X509Certificate(firstCertificate);
    createSecureContext({ca});
  } catch {
    throw new Error("RDS_CA_FILE must be a readable, valid PEM certificate bundle.");
  }
  for (const region of [env.AWS_REGION, env.AWS_DEFAULT_REGION]) {
    if (region && region !== "us-east-1") throw new Error("AWS region must be us-east-1.");
  }
  return {production, host, port, origin, publicHost: publicUrl.host, databaseUrl, bucket,
    dbTls: {ca, rejectUnauthorized: true}};
}
