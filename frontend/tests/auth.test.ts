// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { authConfig, allowedCallback } from "@/lib/auth/config";
import { serverClient } from "@/lib/auth/server";
import { middleware } from "@/middleware";

const site = "https://site.example.org";
const project = "https://project.supabase.co";
const cookie = "sb-project-auth-token";

beforeEach(() => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", site);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", project);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it.each([
  ["NEXT_PUBLIC_SITE_URL", ""],
  ["NEXT_PUBLIC_SITE_URL", "https://example.org/path"],
  ["NEXT_PUBLIC_SITE_URL", "http://site.example.org"],
  ["NEXT_PUBLIC_SUPABASE_URL", "https://localhost:55321"],
  ["NEXT_PUBLIC_SUPABASE_URL", "http://project.supabase.co"],
  ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_secret_test"],
])("fails closed for invalid production %s", async (name, value) => {
  vi.stubEnv(name, value);
  expect(authConfig).toThrow("Invalid public Auth configuration");
  const response = await middleware(new NextRequest(site + "/app"));
  expect(response.status).toBe(503);
  expect(fetch).not.toHaveBeenCalled();
});

it("limits callbacks to the configured endpoint without consuming links", async () => {
  const path = "/auth/confirm?type=email&token_hash=test";
  const response = await middleware(new NextRequest(site + path));
  expect(response.status).toBe(200);
  expect(response.headers.get("referrer-policy")).toBe("no-referrer");
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(response.headers.has("location")).toBe(false);
  for (const origin of [site + ".invalid", site + ":444", "http://site.example.org"]) {
    expect((await middleware(new NextRequest(origin + path))).status).toBe(400);
  }
  for (const query of ["type=email", "type=signup&token_hash=x", "type=email&token_hash=%20",
    "type=email&token_hash=x&next=https://other.example.org", "type=email&type=recovery&token_hash=x"]) {
    expect((await middleware(new NextRequest(site + "/auth/confirm?" + query))).status).toBe(400);
  }
  expect(allowedCallback(new URL(site + "/other?type=email&token_hash=test"), null)).toBe(false);
  expect(allowedCallback(new URL(site + path), "other.example.org")).toBe(false);
  expect(fetch).not.toHaveBeenCalled();
});

it("supports Next's normalized local origin only with the matching Host", async () => {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://127.0.0.1:3000");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:55321");
  const request = new NextRequest(authConfig().callback + "?type=recovery&token_hash=test", { headers: { host: "127.0.0.1:3000" } });
  expect((await middleware(request)).status).toBe(200);
  expect(authConfig().cookieOptions.secure).toBe(false);
});

it("refreshes an expired SDK session for downstream reads and the browser only on this request", async () => {
  const cookies = { getAll: () => [], setAll: vi.fn() };
  expect(serverClient(cookies)).not.toBe(serverClient(cookies));
  const user = { id: "synthetic" };
  const expired = { access_token: "old", refresh_token: "refresh", expires_at: 1, user };
  const encoded = "base64-" + Buffer.from(JSON.stringify(expired)).toString("base64url");
  const request = new NextRequest(site + "/app/clinics", {
    headers: { cookie: `theme=light; ${cookie}.0=${encoded.slice(0, 40)}; ${cookie}.1=${encoded.slice(40)}` },
  });
  vi.mocked(fetch).mockImplementation(async (url) => {
    if (String(url) === project + "/auth/v1/token?grant_type=refresh_token") {
      return Response.json({ access_token: "new", refresh_token: "rotated", expires_in: 3600, user });
    }
    return Response.json(user);
  });
  const response = await middleware(request);
  const fresh = response.cookies.get(cookie);
  expect(fresh).toMatchObject({ secure: true, sameSite: "lax", path: "/" });
  expect(fresh?.value).not.toEqual(encoded);
  expect(request.cookies.has(cookie + ".0")).toBe(false);
  expect(response.cookies.get(cookie + ".1")?.maxAge).toBe(0);
  expect(request.cookies.get(cookie)?.value).toEqual(fresh?.value);
  expect(response.headers.get("x-middleware-request-cookie")).toBe(request.headers.get("cookie"));
  expect(request.cookies.get("theme")?.value).toBe("light");
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(response.headers.get("pragma")).toBe("no-cache");
  expect(response.headers.get("expires")).toBe("0");
  const next = await middleware(new NextRequest(site + "/app"));
  expect(next.cookies.getAll()).toEqual([]);
  expect(next.headers.get("x-middleware-request-cookie")).toBeNull();
});

it("redirects confirmed login and signup visits to the canonical app without overriding recovery", async () => {
  const user = { id: "synthetic", email_confirmed_at: "2026-01-01", is_anonymous: false };
  const session = { access_token: "test", refresh_token: "test", expires_at: 4_000_000_000, user };
  const encoded = "base64-" + Buffer.from(JSON.stringify(session)).toString("base64url");
  const headers = { cookie: `${cookie}=${encoded}` };
  vi.mocked(fetch).mockImplementation(async () => Response.json(user));
  for (const path of ["/login", "/sign-up"]) {
    const response = await middleware(new NextRequest(site + path + "?next=https://other.example.org", { headers }));
    expect(response.headers.get("location")).toBe(site + "/app");
  }
  for (const path of ["/login?expired=1", "/forgot-password", "/reset-password"]) {
    expect((await middleware(new NextRequest(site + path, { headers }))).headers.get("location")).toBeNull();
  }
});
