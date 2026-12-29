import fs from "node:fs";
import path from "node:path";

import { projectRefFromUrl, readEnvFile } from "./env.mjs";

const envPath = path.resolve(process.cwd(), ".env.local");
const env = readEnvFile();
const token = env.SUPABASE_ACCESS_TOKEN;

if (!token) {
  console.error("SUPABASE_ACCESS_TOKEN is missing from .env.local.");
  process.exit(1);
}

async function api(pathname) {
  const res = await fetch(`https://api.supabase.com/v1${pathname}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(`Management API ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
  return res.json();
}

const projects = await api("/projects");
if (!Array.isArray(projects) || projects.length === 0) {
  console.error("No Supabase projects found for this account.");
  process.exit(1);
}

const envRef = projectRefFromUrl(env.NEXT_PUBLIC_SUPABASE_URL || "");
const project =
  (envRef && projects.find((p) => p.id === envRef)) ||
  projects.find((p) => p.name?.toLowerCase() === "lockin") ||
  (projects.length === 1 ? projects[0] : null);

if (!project) {
  console.error("Multiple projects found; set NEXT_PUBLIC_SUPABASE_URL first.");
  process.exit(1);
}

const keys = await api(`/projects/${project.id}/api-keys`);
const publicKey =
  keys.find((k) => k.type === "publishable")?.api_key ??
  keys.find((k) => k.name === "anon")?.api_key;

if (!publicKey) {
  console.error("Could not find a publishable/anon key for the project.");
  process.exit(1);
}

const url = `https://${project.id}.supabase.co`;
let text = fs.readFileSync(envPath, "utf8");
const setLine = (name, value) => {
  const re = new RegExp(`^${name}=.*$`, "m");
  if (re.test(text)) text = text.replace(re, `${name}=${value}`);
  else text += `\n${name}=${value}`;
};
setLine("NEXT_PUBLIC_SUPABASE_URL", url);
setLine("NEXT_PUBLIC_SUPABASE_ANON_KEY", publicKey);

fs.writeFileSync(envPath, text, "utf8");
console.log(`Updated .env.local for project "${project.name}" (${project.id}, ${project.region}, ${project.status}).`);
console.log(`Project URL: ${url}`);
console.log(`Public key: ${publicKey.slice(0, 16)}… (${publicKey.length} chars, hidden)`);
