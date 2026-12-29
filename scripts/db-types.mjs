import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { projectRefFromUrl, readEnvFile } from "./env.mjs";

/**
 * Regenerates `src/types/database.ts` from the hosted Supabase schema using
 * the Supabase CLI and SUPABASE_ACCESS_TOKEN from `.env.local`.
 *
 * Usage: npm run db:types
 */
const env = readEnvFile();
const ref = env.SUPABASE_PROJECT_REF || projectRefFromUrl(env.NEXT_PUBLIC_SUPABASE_URL || "");
const token = env.SUPABASE_ACCESS_TOKEN || "";
if (!ref || !token) {
  console.error("Missing project ref or SUPABASE_ACCESS_TOKEN in .env.local");
  process.exit(1);
}

const cli = path.resolve(process.cwd(), "node_modules/supabase/dist/supabase.js");
const workDir =
  process.env.LOCKIN_CLI_WORKDIR || path.join(os.tmpdir(), "opencode", "lockin-supabase");
fs.mkdirSync(workDir, { recursive: true });

const result = spawnSync(
  process.execPath,
  [cli, "gen", "types", "typescript", `--remote=${ref}`, "--schema", "public"],
  {
    cwd: workDir,
    env: { ...process.env, ...env, SUPABASE_ACCESS_TOKEN: token },
    encoding: "utf8",
    maxBuffer: 20 * 1024 * 1024,
  },
);

const raw = result.stdout ?? "";
const start = raw.indexOf("export type Json");
if (result.status !== 0 || start === -1) {
  console.error("Type generation failed.");
  console.error(
    (result.stderr || result.error?.message || "Unknown error")
      .split("\n")
      .filter((line) => !line.includes(token))
      .slice(0, 12)
      .join("\n"),
  );
  process.exit(result.status || 1);
}

const target = path.resolve(process.cwd(), "src/types/database.ts");
const output = raw.slice(start);
fs.writeFileSync(target, output, "utf8");
console.log(`Wrote ${path.relative(process.cwd(), target)} (${output.length} bytes).`);
