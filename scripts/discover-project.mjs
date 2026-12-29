import { readEnvFile } from "./env.mjs";

const env = readEnvFile();
const token = env.SUPABASE_ACCESS_TOKEN;
if (!token) {
  console.error("No SUPABASE_ACCESS_TOKEN in .env.local");
  process.exit(1);
}

const res = await fetch("https://api.supabase.com/v1/projects", {
  headers: { Authorization: `Bearer ${token}` },
});

if (!res.ok) {
  console.error(`Management API responded ${res.status}: ${(await res.text()).slice(0, 300)}`);
  process.exit(1);
}

const projects = await res.json();
if (!Array.isArray(projects) || projects.length === 0) {
  console.log("No Supabase projects found for this account.");
  process.exit(0);
}

for (const p of projects) {
  console.log(
    JSON.stringify({
      id: p.id,
      name: p.name,
      region: p.region,
      status: p.status,
      created_at: p.created_at,
      organization_id: p.organization_id,
      database_host: p.database?.host,
    }),
  );
}
