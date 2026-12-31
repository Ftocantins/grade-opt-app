import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { authFetch, retryDelay } from "./browser";
import { authConfig } from "./config";
import type { EntryResult } from "./entry";

// Never let a recovery link create a shared workspace session. Only this
// document can update the password, using the client that consumed the link.
let verified: SupabaseClient | undefined;
let expiresAt = 0;

export function forgetRecovery() {
  verified = undefined;
  expiresAt = 0;
}

export function canReset() {
  return !!verified && Date.now() < expiresAt;
}

export async function verifyRecovery(hash: string) {
  forgetRecovery();
  const { url, key } = authConfig();
  const client = createClient(url, key, {
    auth: {
      storageKey: "gradeleve-recovery-" + crypto.randomUUID(),
      persistSession: false, autoRefreshToken: false, detectSessionInUrl: false,
    },
    global: { fetch: authFetch },
  });
  const { data, error } = await client.auth.verifyOtp({ token_hash: hash, type: "recovery" });
  if (!error && data.session?.expires_at && data.user?.email_confirmed_at) {
    expiresAt = data.session.expires_at * 1000;
    verified = client;
  }
  return error;
}

export async function resetPassword(password: string): Promise<EntryResult> {
  const client = verified;
  if (!client || !canReset()) return { state: "error", code: "invalid_link", retry_after_seconds: null };
  if (password.length < 8) return { state: "error", code: "invalid_input", retry_after_seconds: null };
  try {
    const { error } = await client.auth.updateUser({ password });
    if (!error) {
      expiresAt = 0;
      return { state: "password_updated" };
    }
    if (error.status === 429) return { state: "error", code: "rate_limited", retry_after_seconds: retryDelay("reset") };
    if (error.status === 401 || error.status === 403) {
      forgetRecovery();
      return { state: "error", code: "invalid_link", retry_after_seconds: null };
    }
    if (error.status === 422 || error.status === 400) {
      return { state: "error", code: "invalid_input", retry_after_seconds: null };
    }
  } catch {
    // Preserve the verified client for a manual retry on transient failure.
  }
  return { state: "error", code: "unavailable", retry_after_seconds: null };
}

export async function signOutRecovery() {
  if (verified) {
    expiresAt = 0;
    const { error } = await verified.auth.signOut({ scope: "local" });
    if (error) return false;
    forgetRecovery();
  }
  return true;
}
