import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { projectRefFromUrl, readEnvFile } from "./env.mjs";

/**
 * Runs the local Supabase CLI with `.env.local` loaded as environment
 * variables, and supplies standard project flags (`--project-ref`,
 * `--password`, `--db-url`) where the command supports them.
 *
 * Usage: node scripts/supabase-cli.mjs <command> [...args]
 */
const env = readEnvFile();
const args = process.argv.slice(2);
const ref = env.SUPABASE_PROJECT_REF || projectRefFromUrl(env.NEXT_PUBLIC_SUPABASE_URL || "");
const password = env.SUPABASE_DB_PASSWORD || "";
const mergedEnv = {
  ...process.env,
  ...env,
  SUPABASE_PROJECT_REF: ref,
  ...(ref ? { SUPABASE_YES: "true" } : {}),
};

const cli = path.resolve(process.cwd(), "node_modules/supabase/dist/supabase.js");
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
// The Supabase CLI binary is blocked by Controlled Folder Access from writing
// inside Documents, so it can be pointed at a synced copy in Temp.
const projectRoot = process.env.LOCKIN_CLI_WORKDIR || path.resolve(scriptDir, "..");

let finalArgs = args;
const cmd = args[0];

if (cmd === "link") {
  if (!args.includes("--project-ref") && ref) finalArgs = [...finalArgs, "--project-ref", ref];
  // The CLI link command resolves the DB password interactively/from its own
  // state; passing --password prints a warning.
  if (!args.includes("--yes")) finalArgs = [...finalArgs, "--yes"];
}
if (cmd === "db" && args[1] === "push") {
  if (!args.includes("--password") && !args.includes("-p") && password) {
    finalArgs = [...finalArgs, "--password", password];
  }
  if (!args.includes("--yes")) finalArgs = [...finalArgs, "--yes"];
}

const result = spawnSync(process.execPath, [cli, ...finalArgs], {
  cwd: projectRoot,
  env: mergedEnv,
  stdio: "inherit",
});

process.exit(result.status ?? 1);
