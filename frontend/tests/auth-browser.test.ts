import { expect, it, vi } from "vitest";
import { browserClient } from "@/lib/auth/browser";

it("shares one browser client and leaves URL verification to the confirmation action", async () => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://site.example.org");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  vi.stubGlobal("fetch", vi.fn());
  const original = location.href;
  try {
    history.replaceState(null, "", "/auth/confirm?code=unused&type=email&token_hash=test");
    const client = browserClient();
    expect(browserClient()).toBe(client);
    await client.auth.initialize();
    expect(fetch).not.toHaveBeenCalled();
    expect(location.search).toContain("token_hash=test");
    client.auth.stopAutoRefresh();
  } finally {
    history.replaceState(null, "", original);
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});
