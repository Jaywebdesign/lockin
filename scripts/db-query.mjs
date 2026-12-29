import fs from "node:fs";

import { connectDb } from "./db.mjs";

/**
 * Ad-hoc SQL runner for the hosted database.
 * Usage: node scripts/db-query.mjs "select 1"  |  node scripts/db-query.mjs @path/to/file.sql
 */
const input = process.argv.slice(2).join(" ");
if (!input) {
  console.error('Pass SQL, e.g. node scripts/db-query.mjs "select now()"');
  process.exit(1);
}
const sql = input.startsWith("@") ? fs.readFileSync(input.slice(1), "utf8") : input;

const { client } = await connectDb();
try {
  const result = await client.query(sql);
  const results = Array.isArray(result) ? result : [result];
  for (const res of results) {
    if (!res.rows?.length) continue;
    console.log(JSON.stringify(res.rows, null, 2));
  }
} catch (error) {
  console.error("SQL error:", error.message);
  if (error.position) console.error("position:", error.position);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
