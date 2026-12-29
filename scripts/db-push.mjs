import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Pushes local migrations in supabase/migrations to the linked hosted project.
 * Syncs the supabase folder to a temp work directory first because the
 * Supabase CLI cannot write inside Documents (Windows Controlled Folder Access).
 * Links the project (idempotent) before pushing so a fresh checkout works.
 *
 * Usage: npm run db:push   (extra args are forwarded to `supabase db push`)
 */
const scriptDir = fileURLToPath(new URL(".", import.meta.url));
const workDir =
  process.env.LOCKIN_CLI_WORKDIR || path.join(os.tmpdir(), "opencode", "lockin-supabase");
const env = { ...process.env, LOCKIN_CLI_WORKDIR: workDir };

const sync = spawnSync(process.execPath, [`${scriptDir}sync-supabase-workdir.mjs`, "out"], {
  stdio: "inherit",
  env,
});
if (sync.status !== 0) process.exit(sync.status ?? 1);

const link = spawnSync(process.execPath, [`${scriptDir}supabase-cli.mjs`, "link"], {
  stdio: "inherit",
  env,
});
if (link.status !== 0) process.exit(link.status ?? 1);

const push = spawnSync(
  process.execPath,
  [`${scriptDir}supabase-cli.mjs`, "db", "push", "--remote", ...process.argv.slice(2)],
  { stdio: "inherit", env },
);
process.exit(push.status ?? 1);
