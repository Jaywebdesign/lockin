import fs from "node:fs";
import path from "node:path";

/** Parses a simple KEY=VALUE .env file without printing secrets. */
export function readEnvFile(file = ".env.local") {
  const fullPath = path.resolve(process.cwd(), file);
  if (!fs.existsSync(fullPath)) return {};
  const env = {};
  for (const line of fs.readFileSync(fullPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[match[1]] = value;
  }
  return env;
}

/** Extracts the project ref from a Supabase URL like https://abcd.supabase.co */
export function projectRefFromUrl(url) {
  try {
    const host = new URL(url).hostname;
    const [ref] = host.split(".");
    return ref || "";
  } catch {
    return "";
  }
}

export function isPlaceholder(value) {
  if (!value) return true;
  return /your-|project-ref|xxxx|placeholder|sbp_your|the-password/i.test(value);
}
