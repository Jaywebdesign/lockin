import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * Syncs the supabase/ working folder between the project (Documents, where
 * the Supabase CLI cannot write) and an approved temp directory.
 *
 * Usage:
 *   node scripts/sync-supabase-workdir.mjs out   # project -> temp (keeps .temp link state)
 *   node scripts/sync-supabase-workdir.mjs in    # temp -> project (config only)
 */
const projectDir = path.resolve(process.cwd(), "supabase");
const workDir = process.env.LOCKIN_CLI_WORKDIR || path.join(os.tmpdir(), "opencode", "lockin-supabase");
const workSupabase = path.join(workDir, "supabase");
const mode = process.argv[2] || "out";

if (mode === "out") {
  fs.mkdirSync(workSupabase, { recursive: true });
  for (const name of fs.readdirSync(projectDir)) {
    if (name === ".temp") continue;
    const source = path.join(projectDir, name);
    const target = path.join(workSupabase, name);
    fs.rmSync(target, { recursive: true, force: true });
    fs.cpSync(source, target, { recursive: true });
  }
  console.log(`Synced supabase -> ${workSupabase}`);
} else if (mode === "in") {
  // Copy generated config + any CLI metadata back; never overwrite migrations.
  for (const name of fs.readdirSync(workSupabase)) {
    if (name === "migrations" || name === "tests" || name === ".temp") continue;
    const source = path.join(workSupabase, name);
    const target = path.join(projectDir, name);
    fs.cpSync(source, target, { recursive: true });
    console.log(`Synced back: supabase/${name}`);
  }
} else {
  console.error("Unknown mode. Use 'out' or 'in'.");
  process.exit(1);
}

console.log("Workdir:", workDir);
