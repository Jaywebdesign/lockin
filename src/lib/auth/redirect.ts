const AUTH_PAGES = ["/login", "/signup", "/forgot-password", "/auth/callback"];
const DEFAULT_AFTER_AUTH = "/dashboard";

/**
 * Sanitises a post-login redirect target so it can only be an internal path.
 * Returns the fallback when the input is missing, external, or points back to
 * an auth page (which would cause a redirect loop).
 */
export function safeNextPath(next: string | null | undefined, fallback = DEFAULT_AFTER_AUTH): string {
  if (!next) return fallback;

  const value = next.trim();
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }

  // Reject control characters (header/redirect injection attempts).
  if (/[\u0000-\u001f\u007f]/.test(value)) return fallback;

  const [pathname] = value.split(/[?#]/);
  if (!pathname || pathname.startsWith("//")) return fallback;

  if (AUTH_PAGES.some((page) => pathname === page || pathname.startsWith(`${page}/`))) {
    return fallback;
  }

  return value;
}
