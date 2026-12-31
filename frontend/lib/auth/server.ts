import { createServerClient, type CookieMethodsServer } from "@supabase/ssr";
import { authConfig } from "./config";

export function serverClient(cookies: CookieMethodsServer) {
  const { url, key, cookieOptions } = authConfig();
  return createServerClient(url, key, { cookies, cookieOptions });
}
