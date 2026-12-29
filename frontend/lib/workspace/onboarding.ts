import { restoreHours, week, type Interval } from "./operating-hours";
import type { DayOfWeek } from "./types";

export const emptyForm = {
  name: "",
  address: "",
  contact_email: "",
  institutional_email: "",
  professional_count_estimate: "",
  timezone: "America/Sao_Paulo",
};

export type ClinicForm = typeof emptyForm;
export type Field = keyof ClinicForm;
export type Errors = Partial<Record<Field, string>>;
const fields = Object.keys(emptyForm) as Field[];

let zoneNames: string[] | undefined;

export function timeZones() {
  return zoneNames ??= Array.from(new Set([
    ...Intl.supportedValuesOf("timeZone"), emptyForm.timezone, "UTC", "Etc/UTC",
  ])).sort();
}

function email(value: string) {
  const at = value.lastIndexOf("@");
  return value.slice(0, at + 1) + value.slice(at + 1).toLowerCase();
}

function validEmail(value: string) {
  const [local, domain, ...extra] = value.split("@");
  return !!local && !!domain && !extra.length && value.length <= 254
    && !/[\s<>()\[\]\\,;:"]/.test(value) && !/^\.|\.$|\.\./.test(local)
    && domain.includes(".") && domain.split(".").every(label =>
      /^[\p{L}\d-]{1,63}$/u.test(label) && !label.startsWith("-") && !label.endsWith("-"));
}

export function validateIdentity(form: ClinicForm) {
  const errors: Errors = {};
  const name = form.name.trim();
  const address = form.address.trim();
  const contact = form.contact_email.trim();
  const institutional = form.institutional_email.trim();
  const count = form.professional_count_estimate;
  if (!name || [...name].length > 120) errors.name = "Informe um nome de 1 a 120 caracteres.";
  if ([...address].length > 300) errors.address = "Use até 300 caracteres no endereço.";
  if (!validEmail(contact)) errors.contact_email = "Informe um e-mail de contato válido.";
  if (institutional && !validEmail(institutional)) errors.institutional_email = "Informe um e-mail institucional válido.";
  if (count && (!/^\d+$/.test(count) || Number(count) > 200)) {
    errors.professional_count_estimate = "Informe um número inteiro de 0 a 200.";
  }
  if (!timeZones().includes(form.timezone)) errors.timezone = "Selecione um fuso horário da lista.";
  return {
    errors,
    identity: {
      name, address: address || null, contact_email: email(contact),
      institutional_email: institutional ? email(institutional) : null,
      professional_count_estimate: count ? Number(count) : null,
      timezone: form.timezone,
    },
  };
}

export interface Draft {
  step: 1 | 2;
  form: ClinicForm & { operating_hours: Interval[] };
  targetDays: DayOfWeek[];
  pendingKey: string | null;
  body?: string;
  retryAt?: number;
  committedClinicId: string | null;
}

export const initialDraft: Draft = { step: 1, form: { ...emptyForm, operating_hours: [] }, targetDays: week, pendingKey: null, committedClinicId: null };
const prefix = "gradeleve-onboarding-draft-v2:";

// Expiration clears private form data. Keep only a tab-local reminder for the
// original account until it checks its clinics or explicitly signs out.
export const creationReviewKey = "gradeleve:creation-review";

export function needsCreationReview(userId: string, draft: Draft) {
  if (draft.pendingKey || draft.committedClinicId) return false;
  try {
    return sessionStorage.getItem(creationReviewKey) === userId;
  } catch {
    return false;
  }
}

export function acknowledgeCreationReview(userId: string) {
  try {
    if (sessionStorage.getItem(creationReviewKey) === userId) sessionStorage.removeItem(creationReviewKey);
  } catch {
    // When storage is unavailable, the selector uses the lost-request fragment.
  }
}

// Access rechecks unmount the form even when the user stays on the same page.
let fallback: { userId: string; draft: Draft } | undefined;

export function forgetDraftMemory() {
  fallback = undefined;
}

export function submissionBody(form: Draft["form"]) {
  const { identity, errors } = validateIdentity(form);
  if (Object.keys(errors).length || !form.operating_hours.length) return null;
  return JSON.stringify({ ...identity, operating_hours: form.operating_hours });
}

const keyPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function parseDraft(raw: string): Draft {
  const saved = JSON.parse(raw);
  if (typeof saved?.committedClinicId === "string" && keyPattern.test(saved.committedClinicId)) {
    return { ...initialDraft, committedClinicId: saved.committedClinicId };
  }
  if (!saved?.form || (saved.step !== 1 && saved.step !== 2)
      || saved.committedClinicId !== null
      || !fields.every(key => typeof saved.form[key] === "string")) return initialDraft;
  const identity = Object.fromEntries(fields.map(key => [key, saved.form[key]])) as ClinicForm;
  const form = { ...identity, operating_hours: restoreHours(saved.form.operating_hours) };
  const step = saved.step === 2 && !Object.keys(validateIdentity(form).errors).length ? 2 : 1;
  const targetDays = Array.isArray(saved.targetDays) ? week.filter(day => saved.targetDays.includes(day)) : week;
  const draft: Draft = { ...initialDraft, form, targetDays, step };
  if (saved.pendingKey === null) return draft;
  // Never rebuild a changed request under an existing key or send arbitrary stored JSON.
  if (step !== 2 || typeof saved.pendingKey !== "string" || !keyPattern.test(saved.pendingKey)
      || typeof saved.body !== "string" || saved.body !== submissionBody(form)) return initialDraft;
  return { ...draft, pendingKey: saved.pendingKey, body: saved.body,
    retryAt: Number.isSafeInteger(saved.retryAt) ? saved.retryAt : undefined };
}

export function loadDraft(userId: string) {
  if (fallback?.userId === userId) return { draft: fallback.draft, temporary: true };
  try {
    const raw = sessionStorage.getItem(prefix + userId);
    return { draft: raw ? parseDraft(raw) : initialDraft, temporary: false };
  } catch (error) {
    return { draft: initialDraft, temporary: !(error instanceof SyntaxError) };
  }
}

export function saveDraft(userId: string, draft: Draft | null) {
  try {
    if (draft?.pendingKey) sessionStorage.setItem(creationReviewKey, userId);
    else acknowledgeCreationReview(userId);
    if (draft) sessionStorage.setItem(prefix + userId, JSON.stringify(
      draft.committedClinicId ? { committedClinicId: draft.committedClinicId } : draft
    ));
    else sessionStorage.removeItem(prefix + userId);
    forgetDraftMemory();
    return { draft: draft ?? initialDraft, temporary: false };
  } catch {
    fallback = { userId, draft: draft ?? initialDraft };
    return { draft: fallback.draft, temporary: true };
  }
}
