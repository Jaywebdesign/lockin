import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Next.js 16 proxy (the renamed middleware convention).
 *
 * 1. Refreshes the Supabase session on every request and writes updated auth
 *    cookies to the response.
 * 2. Redirects unauthenticated visitors away from protected pages.
 * 3. Redirects signed-in users away from login / signup / forgot-password.
 *
 * Server actions and pages still verify the user themselves — this is only
 * the first line of defence (and the place where the session is refreshed).
 */

const PROTECTED_PREFIXES = [
  "/onboarding",
  "/dashboard",
  "/goals",
  "/tasks",
  "/habits",
  "/progress",
  "/reviews",
  "/settings",
  "/reset-password",
];

const AUTH_PREFIXES = ["/login", "/signup", "/forgot-password"];

const CACHE_HEADERS = ["cache-control", "expires", "pragma"];

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/** Copies refreshed auth cookies and cache headers onto a redirect response. */
function carryOverCookies(target: NextResponse, source: NextResponse): NextResponse {
  source.cookies.getAll().forEach((cookie) => target.cookies.set(cookie));
  for (const name of CACHE_HEADERS) {
    const value = source.headers.get(name);
    if (value) target.headers.set(name, value);
  }
  return target;
}

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Before the project is connected to Supabase, let pages render normally.
  if (!supabaseUrl || !supabaseAnonKey) {
    return response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        for (const [key, value] of Object.entries(headers ?? {})) {
          response.headers.set(key, value);
        }
      },
    },
  });

  // Refresh the session and verify the user with Supabase Auth before making
  // any redirect decisions. (getClaims only verifies the JWT signature, which
  // would keep treating a deleted user's token as signed in and bounce
  // between /dashboard and /login.)
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isAuthenticated = Boolean(user);

  const { pathname, search } = request.nextUrl;

  if (!isAuthenticated && PROTECTED_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix))) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    if (pathname !== "/reset-password") {
      loginUrl.searchParams.set("next", `${pathname}${search}`);
    }
    return carryOverCookies(NextResponse.redirect(loginUrl), response);
  }

  if (isAuthenticated && AUTH_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix))) {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = "/dashboard";
    dashboardUrl.search = "";
    return carryOverCookies(NextResponse.redirect(dashboardUrl), response);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)",
  ],
};
