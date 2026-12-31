export function origin(value: string | undefined) {
  if (!value || value.includes("*") || !URL.canParse(value)) return null;
  const url = new URL(value);
  const local = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
  if (value !== url.origin && value !== url.origin + "/") return null;
  if (local && process.env.NODE_ENV === "production") return null;
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) return null;
  return url.origin;
}

export function authConfig() {
  const site = origin(process.env.NEXT_PUBLIC_SITE_URL);
  const url = origin(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!site || !url || !key || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) {
    throw new Error("Invalid public Auth configuration");
  }
  return {
    url,
    key,
    callback: site + "/auth/confirm",
    cookieOptions: { secure: site.startsWith("https:"), sameSite: "lax" as const, path: "/" },
  };
}

// Next normalizes loopback URLs to localhost. Check the original Host as well.
export function allowedCallback(url: URL, host: string | null) {
  const expected = new URL(authConfig().callback);
  if (host && host !== expected.host) return false;
  if (process.env.NODE_ENV !== "production" && expected.hostname === "127.0.0.1"
      && host === expected.host && url.hostname === "localhost") {
    expected.hostname = "localhost";
  }
  if (url.origin !== expected.origin || url.pathname !== expected.pathname) return false;
  const params = url.searchParams;
  const type = params.get("type");
  return (type === "email" || type === "recovery")
    && params.getAll("type").length === 1
    && params.getAll("token_hash").length === 1
    && Boolean(params.get("token_hash")?.trim())
    && [...params.keys()].every(key => ["type", "token_hash", "_rsc"].includes(key));
}
