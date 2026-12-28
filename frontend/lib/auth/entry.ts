import { authConfig } from "./config";
import { browserClient, retryDelay } from "./browser";
import { canReset, verifyRecovery } from "./recovery";

type Action =
  | { kind: "recovery"; email: string }
  | { kind: "verifyRecovery"; hash: string }
  | { kind: "signup"; email: string; password: string; name: string }
  | { kind: "login"; email: string; password: string }
  | { kind: "resend"; email: string }
  | { kind: "verify"; hash: string };

type Failure = "invalid_credentials" | "confirmation_required" | "invalid_link" | "invalid_input" | "unavailable";
export type EntryResult =
  | { state: "email_sent" | "authenticated" | "recovery_verified" | "password_updated" | "signed_out" }
  | { state: "error"; code: Failure; retry_after_seconds: null }
  | { state: "error"; code: "rate_limited"; retry_after_seconds: number };

function failure(code: Failure): EntryResult {
  return { state: "error", code, retry_after_seconds: null };
}

export async function enter(action: Action): Promise<EntryResult> {
  try {
    if (action.kind === "signup" && (process.env.NODE_ENV === "production" ||
        authConfig().url !== "http://127.0.0.1:55321")) {
      return failure("unavailable");
    }
    if (action.kind === "verifyRecovery") {
      const error = await verifyRecovery(action.hash);
      if (!error && canReset()) return { state: "recovery_verified" };
      if (error?.status === 429) {
        return { state: "error", code: "rate_limited", retry_after_seconds: retryDelay("verify") };
      }
      return failure(error && (!error.status || error.status >= 500) ? "unavailable" : "invalid_link");
    }
    const { auth } = browserClient();
    if (action.kind === "recovery") {
      const { error } = await auth.resetPasswordForEmail(action.email);
      if (error?.status === 429) {
        return { state: "error", code: "rate_limited", retry_after_seconds: retryDelay("recovery") };
      }
      if (error && (!error.status || error.status >= 500)) return failure("unavailable");
      return { state: "email_sent" };
    }
    const { data, error } = await (() => {
      switch (action.kind) {
        case "signup":
          return auth.signUp({
            email: action.email, password: action.password, options: { data: { full_name: action.name } },
          });
        case "login":
          return auth.signInWithPassword({ email: action.email, password: action.password });
        case "resend":
          return auth.resend({ type: "signup", email: action.email });
        case "verify":
          return auth.verifyOtp({ token_hash: action.hash, type: "email" });
      }
    })();

    if (error) {
      if (error.status === 429) {
        return { state: "error", code: "rate_limited", retry_after_seconds: retryDelay(action.kind) };
      }
      if (!error.status || error.status >= 500) return failure("unavailable");
      if (action.kind === "verify") return failure("invalid_link");
      if (action.kind === "login") {
        return failure(error.code === "email_not_confirmed" ? "confirmation_required" : "invalid_credentials");
      }
      if (error.code === "weak_password" || error.code === "email_address_invalid") return failure("invalid_input");
      // Do not disclose purchase eligibility or account existence.
      return { state: "email_sent" };
    }
    if (action.kind === "signup" || action.kind === "resend") return { state: "email_sent" };
    if (!data.session || !data.user?.email_confirmed_at) return failure("unavailable");
    return { state: "authenticated" };
  } catch {
    return failure("unavailable");
  }
}
