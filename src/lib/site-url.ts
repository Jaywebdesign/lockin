import { headers } from "next/headers";

/**
 * Absolute base URL of the app, used for auth redirect links (email
 * confirmation, password reset). Prefers APP_URL so links always match the
 * URL configured in Supabase Auth; falls back to request headers.
 */
export async function getBaseUrl(): Promise<string> {
  const configured = process.env.APP_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");

  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  const proto =
    headerList.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");

  if (host) return `${proto}://${host}`;
  return "http://localhost:3000";
}
