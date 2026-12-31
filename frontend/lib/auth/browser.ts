"use client";

import { createBrowserClient } from "@supabase/ssr";
import { authConfig } from "./config";

// AuthError drops response headers. Retain only the cooldown per Auth operation.
const delays = new Map<string, number>();

export function retryDelay(operation: string) {
  const endpoints: Record<string, string> = { login: "token", reset: "user", recovery: "recover" };
  return delays.get(endpoints[operation] ?? operation) ?? 60;
}

export const authFetch: typeof fetch = async (input, init) => {
  const response = await fetch(input, init);
  if (response.status === 429) {
    const operation = new URL(response.url).pathname.split("/").pop();
    const seconds = Number(response.headers.get("Retry-After"));
    if (operation) delays.set(operation, Number.isSafeInteger(seconds) && seconds > 0 ? seconds : 60);
  }
  return response;
};

export function browserClient() {
  const { url, key, cookieOptions } = authConfig();
  return createBrowserClient(url, key, {
    cookieOptions,
    global: { fetch: authFetch },
    // Confirmation and recovery require a deliberate verifyOtp action.
    auth: { detectSessionInUrl: false },
  });
}
