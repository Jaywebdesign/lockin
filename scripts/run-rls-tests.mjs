import fs from "node:fs";
import path from "node:path";

import { connectDb } from "./db.mjs";

/**
 * Runs the pgTAP RLS/constraint test file against the hosted Supabase
 * database directly (no local Docker required). Everything rolls back.
 */
const testFile = process.argv[2] || "supabase/tests/rls_and_constraints_test.sql";
const sql = fs.readFileSync(path.resolve(process.cwd(), testFile), "utf8");

const { client } = await connectDb();

try {
  await client.query("set search_path = public, extensions;");
  const results = await client.query(sql);
  const list = Array.isArray(results) ? results : [results];

  const lines = [];
  let plan = null;
  for (const result of list) {
    for (const row of result.rows ?? []) {
      for (const value of Object.values(row)) {
        if (typeof value !== "string") continue;
        if (value.includes("..") && /^\d+\.\.\d+$/.test(value.trim())) plan = value.trim();
        let current = null;
        for (const line of value.split(/\r?\n/)) {
          if (/^(not )?ok \d+/.test(line)) {
            const previous = current;
            current = { ok: !line.startsWith("not ok"), line, diagnostics: [] };
            if (previous) lines.push(previous);
            if (line.startsWith("not ok")) {
              // Some pgTAP versions append diagnostics on following lines.
            }
          } else if (line.startsWith("#")) {
            if (current) current.diagnostics.push(line);
          }
        }
        if (current) lines.push(current);
      }
    }
  }

  const failed = lines.filter((entry) => !entry.ok);
  for (const entry of failed) {
    console.log(entry.line);
    for (const diagnostic of entry.diagnostics) console.log(`  ${diagnostic}`);
  }

  const planned = plan ? Number(plan.split("..")[1]) : null;
  console.log(
    `\npgTAP: ${lines.length - failed.length}/${lines.length} assertions passed (plan ${plan ?? "missing"}).`,
  );
  if (planned !== null && lines.length !== planned) {
    console.error(`Mismatch: ${lines.length} assertions ran but plan expected ${planned}.`);
    process.exitCode = 1;
  } else {
    process.exitCode = failed.length === 0 && lines.length > 0 ? 0 : 1;
  }
} catch (error) {
  console.error("Test run failed:", error.message);
  if (error.position) console.error("at position", error.position);
  try {
    await client.query("rollback;");
  } catch {}
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
