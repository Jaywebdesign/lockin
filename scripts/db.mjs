import path from "node:path";

import pg from "pg";

import { projectRefFromUrl, readEnvFile } from "./env.mjs";

/** Connects to the hosted Supabase Postgres via the first reachable pooler. */
export async function connectDb({ quiet = false } = {}) {
  const env = readEnvFile();
  const ref = projectRefFromUrl(env.NEXT_PUBLIC_SUPABASE_URL || "");
  const password = env.SUPABASE_DB_PASSWORD;
  if (!ref || !password) {
    throw new Error("Missing project ref or SUPABASE_DB_PASSWORD in .env.local");
  }

  const candidates = [
    { label: "direct IPv6", host: `db.${ref}.supabase.co`, port: 5432, user: "postgres" },
    { label: "pooler session (aws-0)", host: "aws-0-eu-west-1.pooler.supabase.com", port: 5432, user: `postgres.${ref}` },
    { label: "pooler session (aws-1)", host: "aws-1-eu-west-1.pooler.supabase.com", port: 5432, user: `postgres.${ref}` },
    { label: "pooler transaction (aws-0)", host: "aws-0-eu-west-1.pooler.supabase.com", port: 6543, user: `postgres.${ref}` },
    { label: "pooler transaction (aws-1)", host: "aws-1-eu-west-1.pooler.supabase.com", port: 6543, user: `postgres.${ref}` },
  ];

  for (const candidate of candidates) {
    const attempt = new pg.Client({
      host: candidate.host,
      port: candidate.port,
      user: candidate.user,
      password,
      database: "postgres",
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 8000,
      statement_timeout: 60000,
    });
    try {
      await attempt.connect();
      if (!quiet) console.log(`Connected via ${candidate.label} (${candidate.host}:${candidate.port}).`);
      return { client: attempt, ref, password };
    } catch (error) {
      if (!quiet) console.log(`Could not connect via ${candidate.label}: ${error.code || error.message}`);
      try {
        await attempt.end();
      } catch {}
    }
  }

  throw new Error("No database connection route succeeded.");
}

export { path };
