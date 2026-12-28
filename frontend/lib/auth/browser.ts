"use client";

import { createBrowserClient } from "@supabase/ssr";
import { authConfig } from "./config";

export function browserClient() {
  const { url, key, cookieOptions } = authConfig();
  return createBrowserClient(url, key, {
    cookieOptions,
    // Confirmation and recovery require a deliberate verifyOtp action.
    auth: { detectSessionInUrl: false },
  });
}
