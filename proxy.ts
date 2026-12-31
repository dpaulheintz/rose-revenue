import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { connected, cookieOptions, SUPABASE_KEY, SUPABASE_URL } from "@/src/crm/lib/env";

const OPEN = ["/crm/login", "/crm/forgot-password", "/crm/reset-password"];

/**
 * CRM only: keeps the login fresh, sends signed-out people to the login page,
 * and tells search engines to stay away. This is a convenience, not the lock:
 * every page and action checks the user again, and so does the database.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { pathname } = request.nextUrl;

  if (connected && pathname.startsWith("/crm")) {
    const sb = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
      cookieOptions,
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          for (const { name, value } of list) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of list) response.cookies.set(name, value, options);
        },
      },
    });
    const { data } = await sb.auth.getUser();
    if (!data.user && !OPEN.includes(pathname)) {
      const login = new URL("/crm/login", request.url);
      if (pathname !== "/crm") login.searchParams.set("next", pathname);
      const away = NextResponse.redirect(login);
      for (const c of response.cookies.getAll()) away.cookies.set(c);
      response = away;
    }
  }

  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  if (pathname.startsWith("/crm")) {
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("X-Frame-Options", "DENY");
    // Reset links carry a one-time code in the address; never pass it along.
    response.headers.set("Referrer-Policy", "same-origin");
  }
  return response;
}

export const config = { matcher: ["/crm", "/crm/:path*", "/api/agent/:path*"] };
