import { origin } from "@/lib/auth/config";
import { sessionRead } from "@/lib/auth/session";

export interface Membership {
  clinic_id: string;
  clinic_name: string;
  role: "gestor" | "gerente";
  permissions: string[];
}

export interface WorkspaceEntry {
  user: { id: string; email: string; full_name: string | null };
  memberships: Membership[];
  clinic_creation: { allowed: boolean; remaining_clinics: number };
}

export type EntryResult =
  | { state: "verified"; entry: WorkspaceEntry }
  | { state: "unauthenticated" | "denied" | "unavailable" }
  | { state: "limited"; seconds: number };

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

function isMembership(value: unknown): value is Membership {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<Membership>;
  return typeof item.clinic_id === "string" && uuid.test(item.clinic_id)
    && typeof item.clinic_name === "string" && !!item.clinic_name.trim()
    && (item.role === "gestor" || item.role === "gerente")
    && Array.isArray(item.permissions) && item.permissions.every(key => typeof key === "string");
}

function validEntry(value: unknown, subject: string): value is WorkspaceEntry {
  if (!value || typeof value !== "object") return false;
  const { user, memberships, clinic_creation: capacity } = value as Partial<WorkspaceEntry>;
  return !!user && user.id === subject && uuid.test(user.id)
    && typeof user.email === "string" && !!user.email
    && (user.full_name === null || typeof user.full_name === "string")
    && Array.isArray(memberships) && memberships.every(isMembership)
    && new Set(memberships.map(m => m.clinic_id)).size === memberships.length
    && !!capacity && Number.isSafeInteger(capacity.remaining_clinics)
    && capacity.remaining_clinics >= 0 && capacity.allowed === (capacity.remaining_clinics > 0);
}

// /me is account-scoped. Only FastAPI determines which clinics are active.
export async function getMe(signal: AbortSignal): Promise<EntryResult> {
  const api = origin(process.env.NEXT_PUBLIC_API_URL);
  if (!api) return { state: "unavailable" };
  let subject = "";
  const response = await sessionRead((token, id) => {
    subject = id;
    return fetch(api + "/me", {
      method: "GET", cache: "no-store", credentials: "omit", redirect: "error",
      referrerPolicy: "no-referrer", signal,
      headers: { Accept: "application/json", Authorization: "Bearer " + token },
    });
  }, signal);
  if (response.status === 401) return { state: "unauthenticated" };
  if (response.status === 403) return { state: "denied" };
  if (response.status === 429) {
    const seconds = Number(response.headers.get("Retry-After"));
    return { state: "limited", seconds: Number.isSafeInteger(seconds) && seconds > 0 ? seconds : 60 };
  }
  if (response.status !== 200) return { state: "unavailable" };
  const entry: unknown = await response.json().catch(() => null);
  return validEntry(entry, subject) ? { state: "verified", entry } : { state: "unavailable" };
}
