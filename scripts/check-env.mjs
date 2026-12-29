import { isPlaceholder, projectRefFromUrl, readEnvFile } from "./env.mjs";

const env = readEnvFile();
const keys = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_ACCESS_TOKEN",
  "SUPABASE_DB_PASSWORD",
  "APP_URL",
];

for (const key of keys) {
  const value = env[key] || "";
  const state = !value ? "MISSING" : isPlaceholder(value) ? "PLACEHOLDER" : "set";
  const extra =
    key === "NEXT_PUBLIC_SUPABASE_URL"
      ? ` (${value || "—"}, ref: ${projectRefFromUrl(value) || "—"})`
      : key === "NEXT_PUBLIC_SUPABASE_ANON_KEY"
        ? ` (starts with: ${value.slice(0, 12)}…)`
        : "";
  console.log(`${key}: ${state}${extra}`);
}
