import { origin } from "@/lib/auth/config";
import { sessionWrite } from "@/lib/auth/session";

export const notices = {
  subscription_required: "Assinatura necessária.",
  clinic_limit_reached: "Limite de clínicas atingido.",
  access_denied: "Acesso indisponível.",
  idempotency_conflict: "Esta solicitação já foi usada com outros dados.",
  lost: "Não foi possível confirmar a criação.",
};

const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;

type Result =
  | { state: "created"; clinicId: string }
  | { state: "review"; reason: keyof typeof notices }
  | { state: "invalid"; paths: string[] }
  | { state: "retry"; seconds?: number; requestId?: string }
  | { state: "expired" };

export async function postClinic(userId: string, intent: { pendingKey: string; body: string },
  signal: AbortSignal): Promise<Result> {
  const api = origin(process.env.NEXT_PUBLIC_API_URL);
  if (!api) return { state: "retry" };
  const response = await sessionWrite(userId, intent, (token, key, body) => fetch(api + "/clinics", {
    method: "POST", body, signal, cache: "no-store", credentials: "omit", redirect: "error",
    referrerPolicy: "no-referrer", headers: {
      Authorization: "Bearer " + token, "Content-Type": "application/json", "Idempotency-Key": key,
    },
  }), signal);
  if (response.status === 401) return { state: "expired" };
  if (response.status === 429) {
    const seconds = Number(response.headers.get("Retry-After"));
    return { state: "retry", seconds: Number.isSafeInteger(seconds) && seconds > 0 ? seconds : 60 };
  }
  const data = await response.json().catch(() => null);
  if ((response.status === 200 || response.status === 201) && data?.creator_user_id === userId
      && typeof data.clinic_id === "string" && uuid.test(data.clinic_id)) {
    return { state: "created", clinicId: data.clinic_id };
  }
  const requestId = data?.error?.request_id;
  if (response.status === 500 && typeof requestId === "string" && uuid.test(requestId)) {
    return { state: "retry", requestId };
  }
  const code = data?.error?.code;
  if (response.status === 403) {
    return { state: "review", reason: code === "subscription_required" || code === "clinic_limit_reached"
      ? code : "access_denied" };
  }
  if (response.status === 409) return { state: "review", reason: "idempotency_conflict" };
  if (response.status === 422 && code === "validation_error" && Array.isArray(data.error.fields)) {
    return { state: "invalid", paths: data.error.fields.flatMap((field: { path?: unknown }) =>
      typeof field?.path === "string" ? [field.path] : []) };
  }
  return { state: "retry" };
}
