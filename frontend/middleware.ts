import type { SetAllCookies } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { allowedCallback, authConfig } from "@/lib/auth/config";
import { serverClient } from "@/lib/auth/server";

export async function middleware(request: NextRequest) {
  const headers = new Headers({ "Cache-Control": "private, no-store" });
  const writes: Parameters<SetAllCookies>[0] = [];
  let openWorkspace = false;
  try {
    if (request.nextUrl.pathname.replace(/\/$/, "") === "/auth/confirm") {
      headers.set("Referrer-Policy", "no-referrer");
      if (!allowedCallback(new URL(request.nextUrl.href), request.headers.get("host"))) {
        return new NextResponse(null, { status: 400, headers });
      }
    }

    const client = serverClient({
      getAll: () => request.cookies.getAll(),
      setAll(changes, cacheHeaders) {
        for (const { name, value, options } of changes) {
          if (options.maxAge === 0) request.cookies.delete(name);
          else request.cookies.set(name, value);
        }
        writes.push(...changes);
        for (const [name, value] of Object.entries(cacheHeaders)) headers.set(name, value);
      },
    });
    // /me still authorizes workspace reads. Leave the expired-session login
    // available if the API rejected a token that Auth still recognizes.
    const { data: { user } } = await client.auth.getUser();
    const { pathname, searchParams } = request.nextUrl;
    openWorkspace = !!user?.email_confirmed_at && !user.is_anonymous &&
      (pathname === "/sign-up" || (pathname === "/login" && searchParams.get("expired") !== "1"));
  } catch {
    return new NextResponse(null, { status: 503, headers });
  }

  const response = openWorkspace
    ? NextResponse.redirect(new URL("/app", authConfig().callback), { headers })
    : NextResponse.next({ request: { headers: request.headers }, headers });
  for (const { name, value, options } of writes) response.cookies.set(name, value, options);
  return response;
}

export const config = {
  matcher: [
    "/app/:path*", "/login", "/sign-up", "/check-email",
    "/forgot-password", "/reset-password", "/auth/confirm",
  ],
};
