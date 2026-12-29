import { creationReviewKey, forgetDraftMemory } from "@/lib/workspace/onboarding";
import { browserClient } from "./browser";
import type { EntryResult } from "./entry";
import { forgetRecovery, signOutRecovery } from "./recovery";

export function clearAccountState(reason: "logout" | "expired" = "logout") {
  forgetDraftMemory();
  try {
    if (reason === "logout") sessionStorage.removeItem(creationReviewKey);
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith("gradeleve:active:") || key.startsWith("gradeleve-onboarding-draft-v2:")
          || key === "gradeleve-onboarding-draft-v1") sessionStorage.removeItem(key);
    }
    localStorage.removeItem("gradeleve-workspace-v1");
  } catch {
    // Storage can be disabled. Still unmount the workspace and sign out.
  }
}

export async function signOutLocal(): Promise<EntryResult> {
  clearAccountState();
  try {
    if (await signOutRecovery()) {
      const { error } = await browserClient().auth.signOut({ scope: "local" });
      if (!error) return { state: "signed_out" };
    }
  } catch {
    // Keep the UI locked until a retry succeeds.
  }
  return { state: "error", code: "unavailable", retry_after_seconds: null };
}

export function watchSession(onEnd: () => void) {
  const { auth } = browserClient();
  let subject: string | undefined;
  const { data } = auth.onAuthStateChange((event, session) => {
    const switched = subject && session && session.user.id !== subject;
    subject = session?.user.id;
    if (event === "SIGNED_IN" && !switched) {
      window.dispatchEvent(new Event("gradeleve:signed-in"));
    }
    if (event === "SIGNED_OUT" || switched) {
      forgetRecovery();
      clearAccountState();
      onEnd();
    }
  });
  // A suspended tab can miss the SDK broadcast. Recheck the shared cookie
  // on resume without interpreting a provider outage as a logout.
  async function resume() {
    const previous = subject;
    if (!previous || document.hidden) return;
    try {
      const { data, error } = await auth.getSession();
      if (!error && subject === previous && data.session?.user.id !== previous) {
        subject = undefined;
        forgetRecovery();
        clearAccountState();
        onEnd();
      }
    } catch {
      // A failed transport is not evidence of session loss.
    }
  }
  window.addEventListener("pageshow", resume);
  document.addEventListener("visibilitychange", resume);
  return () => {
    subject = undefined;
    window.removeEventListener("pageshow", resume);
    document.removeEventListener("visibilitychange", resume);
    data.subscription.unsubscribe();
  };
}

function expired() {
  clearAccountState("expired");
  window.dispatchEvent(new Event("gradeleve:expired"));
  return new Response(null, { status: 401 });
}

// Writes may use the bounded refresh only with a frozen, actor-bound intent.
export function sessionWrite(
  userId: string,
  intent: Readonly<{ pendingKey: string; body: string }>,
  send: (token: string, key: string, body: string) => Promise<Response>,
  signal: AbortSignal,
) {
  const { pendingKey, body } = intent;
  return withRefresh((token, subject) => {
    if (subject !== userId) throw new Error("Account changed");
    return send(token, pendingKey, body);
  }, signal);
}

export const sessionRead = withRefresh;

// A transport failure is retryable by the user and never signs them out.
async function withRefresh(
  request: (accessToken: string, subject: string) => Promise<Response>,
  signal?: AbortSignal,
): Promise<Response> {
  const unavailable = () => new Response(null, { status: 503 });
  try {
    const { auth } = browserClient();
    signal?.throwIfAborted();
    const { data: { session }, error } = await auth.getSession();
    signal?.throwIfAborted();
    if (error && (!error.status || error.status >= 500 || error.status === 429)) return unavailable();
    if (!session || error) return expired();
    const response = await request(session.access_token, session.user.id);
    signal?.throwIfAborted();
    if (response.status !== 401) return response;

    const refreshed = await auth.refreshSession();
    signal?.throwIfAborted();
    if (refreshed.error) {
      const status = refreshed.error.status;
      return status === 400 || status === 401 || status === 403 ? expired() : unavailable();
    }
    const next = refreshed.data.session;
    if (!next) return expired();
    if (next.user.id !== session.user.id) return new Response(null, { status: 401 });
    const retry = await request(next.access_token, next.user.id);
    signal?.throwIfAborted();
    return retry.status === 401 ? expired() : retry;
  } catch {
    return unavailable();
  }
}
