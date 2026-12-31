import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import ClinicSetupPage from "@/app/(workspace)/app/clinics/new/page";
import ClinicsSelectorPage from "@/app/(workspace)/app/clinics/page";
import {
  acknowledgeCreationReview, creationReviewReason, initialDraft, loadDraft,
  recordCreationConflict, rememberReview, saveDraft, startSetup, endSetup,
} from "@/lib/workspace/onboarding";
import { clearAccountState } from "@/lib/auth/session";
import { expiredDestination, loginDestination } from "@/lib/workspace/routing";
import { postClinic } from "@/lib/api/clinics";

const { auth, access, router } = vi.hoisted(() => ({
  auth: { getSession: vi.fn(), refreshSession: vi.fn() }, access: vi.fn(), router: { replace: vi.fn() },
}));
vi.mock("@/lib/auth/browser", () => ({ browserClient: () => ({ auth }) }));
vi.mock("@/lib/auth/workspace-access", () => ({ useWorkspaceAccess: access }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const user = "11111111-1111-4111-8111-111111111111";
const clinic = "22222222-2222-4222-8222-222222222222";
const key = "gradeleve-onboarding-draft-v2:" + user;
const hours = [{ weekday: 2, start: "12:00", end: "13:00" }];
const form = { ...initialDraft.form, name: " Alfa ", contact_email: "Ana@EXAMPLE.org", operating_hours: hours };
const draft = { ...initialDraft, form, step: 2 } as const;
const session = (id = user, token = "first") => ({ data: { session: { user: { id }, access_token: token } } });
const request = vi.fn();
const success = (status: number) => Response.json({ creator_user_id: user, clinic_id: clinic }, { status });
const error = (status: number, code: string, paths: string[] = []) => Response.json({
  error: { code, fields: paths.map(path => ({ path, code: "invalid_format" })) },
}, { status });
const allow = (allowed: boolean) => access.mockReturnValue({
  entry: { user: { id: user, email: "ana@example.org" }, memberships: [], clinic_creation: { allowed } },
});
const finish = () => screen.getByText("Concluir e abrir dashboard");
const send = async () => act(async () => { fireEvent.click(finish()); });

beforeEach(() => {
  history.replaceState(null, "", "/app/clinics/new");
  allow(true);
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example.org");
  vi.stubGlobal("fetch", request);
  auth.getSession.mockResolvedValue(session());
  saveDraft(user, draft);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  sessionStorage.clear();
  history.replaceState(null, "", "/");
});

it("blocks empty hours and freezes one normalized intent before sending, even on double click", async () => {
  saveDraft(user, { ...draft, form: { ...form, operating_hours: [] } });
  const pending = Promise.withResolvers<Response>();
  request.mockReturnValue(pending.promise);
  render(<ClinicSetupPage />);
  expect(finish()).toBeDisabled();
  fireEvent.click(screen.getByLabelText("Terça-feira 12:00–13:00"));
  const button = finish();
  await act(async () => { button.click(); button.click(); });
  expect(request).toHaveBeenCalledOnce();
  expect(screen.getByText("Criando clínica…")).toBeVisible();
  expect(screen.queryByRole("link")).toBeNull();
  expect(screen.queryByRole("table")).toBeNull();
  const frozen = loadDraft(user).draft;
  expect(frozen.pendingKey).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
  expect(JSON.parse(frozen.body!)).toEqual({ name: "Alfa", address: null, contact_email: "Ana@example.org",
    institutional_email: null, professional_count_estimate: null, timezone: "America/Sao_Paulo", operating_hours: hours });
  expect(request).toHaveBeenCalledWith("https://api.example.org/clinics", {
    method: "POST", credentials: "omit", cache: "no-store", redirect: "error", referrerPolicy: "no-referrer",
    signal: expect.any(AbortSignal), body: frozen.body, headers: {
      Authorization: "Bearer first", "Idempotency-Key": frozen.pendingKey, "Content-Type": "application/json",
    },
  });
  expect(sessionStorage.getItem(key)).not.toContain("Bearer");
  await act(async () => pending.resolve(success(201)));
  expect(JSON.parse(sessionStorage.getItem(key)!)).toEqual({ committedClinicId: clinic });
  expect(screen.getByText("Clínica criada.")).toBeVisible();
});

it("times out at 15 seconds, ignores late success and replays after reload without remaining capacity", async () => {
  vi.useFakeTimers();
  const late = Promise.withResolvers<Response>();
  request.mockReturnValueOnce(late.promise).mockResolvedValueOnce(success(200));
  const page = render(<ClinicSetupPage />);
  await send();
  act(() => vi.advanceTimersByTime(14999));
  expect(screen.getByText("Criando clínica…")).toBeVisible();
  act(() => vi.advanceTimersByTime(1));
  expect(request.mock.calls[0]![1].signal.aborted).toBe(true);
  await act(async () => late.resolve(success(201)));
  expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível confirmar a criação.");
  page.unmount();
  access.mockReturnValue({ entry: { user: { id: user }, memberships: [{ clinic_id: clinic }], clinic_creation: { allowed: false } } });
  const retry = render(<ClinicSetupPage />);
  expect(screen.queryByRole("table")).toBeNull();
  await act(async () => { fireEvent.click(screen.getByText("Tentar novamente")); });
  expect(request).toHaveBeenCalledTimes(2);
  expect(request.mock.calls[1]![1]).toMatchObject({
    body: request.mock.calls[0]![1].body, headers: request.mock.calls[0]![1].headers,
  });
  retry.unmount();
  access.mockReturnValue({ entry: { user: { id: user }, memberships: [{ clinic_id: clinic, role: "gerente" }] } });
  render(<ClinicSetupPage />);
  expect(router.replace).toHaveBeenCalledWith("/app/" + clinic + "/schedule");
  expect(request).toHaveBeenCalledTimes(2);
});

it.each(["same", "switched", "expired"])("bounds the 401 retry for a %s session", async mode => {
  const expired = vi.fn();
  window.addEventListener("gradeleve:expired", expired);
  auth.refreshSession.mockResolvedValue(session(mode === "switched" ? clinic : user, "second"));
  request.mockResolvedValueOnce(new Response(null, { status: 401 }))
    .mockResolvedValueOnce(mode === "expired" ? new Response(null, { status: 401 }) : success(201));
  await sendFromWizard();
  expect(auth.refreshSession).toHaveBeenCalledOnce();
  expect(request).toHaveBeenCalledTimes(mode === "switched" ? 1 : 2);
  if (mode !== "switched") {
    const first = request.mock.calls[0]![1];
    expect(request.mock.calls[1]![1]).toMatchObject({
      body: first.body, headers: { ...first.headers, Authorization: "Bearer second" },
    });
  }
  expect(expired).toHaveBeenCalledTimes(mode === "expired" ? 1 : 0);
  if (mode === "expired") expect(sessionStorage.getItem(key)).toBeNull();
  window.removeEventListener("gradeleve:expired", expired);
});

async function sendFromWizard() {
  render(<ClinicSetupPage />);
  await send();
}

it("keeps a rate limit across reload and preserves the intent through outages", async () => {
  vi.useFakeTimers();
  request.mockResolvedValueOnce(new Response(null, { status: 429, headers: { "Retry-After": "3" } }))
    .mockRejectedValueOnce(Error("offline")).mockResolvedValueOnce(new Response(null, { status: 503 }));
  const page = render(<ClinicSetupPage />);
  await send();
  page.unmount();
  render(<ClinicSetupPage />);
  expect(screen.getByText("Tente novamente em 3 s.")).toBeDisabled();
  act(() => vi.advanceTimersByTime(2999));
  expect(screen.getByText("Tente novamente em 1 s.")).toBeDisabled();
  act(() => vi.advanceTimersByTime(1));
  for (let i = 1; i <= 2; i++) {
    await act(async () => { fireEvent.click(screen.getByText("Tentar novamente")); });
    expect(request.mock.calls[i]![1].headers).toEqual(request.mock.calls[0]![1].headers);
    expect(request.mock.calls[i]![1].body).toBe(request.mock.calls[0]![1].body);
  }
});

it("unlocks a rejected request and focuses the earliest field before a new intent", async () => {
  request.mockResolvedValueOnce(error(422, "validation_error", ["operating_hours.0.start", "name"]))
    .mockResolvedValueOnce(error(422, "validation_error", ["operating_hours.0.start"]));
  await sendFromWizard();
  const name = screen.getByLabelText("Nome da clínica");
  expect(name).toHaveFocus();
  expect(name).toHaveValue(" Alfa ");
  expect(loadDraft(user).draft.pendingKey).toBeNull();
  fireEvent.change(name, { target: { value: "Beta" } });
  fireEvent.click(screen.getByText("Continuar para funcionamento"));
  await send();
  expect(request.mock.calls[1]![1].headers["Idempotency-Key"]).not.toBe(request.mock.calls[0]![1].headers["Idempotency-Key"]);
  expect(screen.getByRole("alert")).toHaveTextContent("Revise os horários");
  expect(screen.getByLabelText("Segunda-feira 07:00–08:00")).toHaveFocus();
});

it.each(["lost", "idempotency_conflict", "subscription_required", "clinic_limit_reached", "access_denied"])(
  "returns to the protected selector without resending on %s", async reason => {
    if (reason === "lost") {
      sessionStorage.clear();
      history.replaceState(null, "", "#confirmar-criacao");
      render(<ClinicSetupPage />);
    } else {
      request.mockResolvedValue(error(reason === "idempotency_conflict" ? 409 : 403, reason));
      await sendFromWizard();
    }
    expect(router.replace).toHaveBeenCalledWith("/app/clinics#" + reason);
    expect(sessionStorage.getItem(key)).toBeNull();
    cleanup();
    history.replaceState(null, "", "/app/clinics#" + reason);
    render(<ClinicsSelectorPage />);
    expect(screen.getByRole("alert")).toBeVisible();
    if (reason === "lost" || reason === "idempotency_conflict") {
      expect(screen.queryByText("Configurar nova clínica")).toBeNull();
      fireEvent.click(screen.getByText("Já conferi minhas clínicas"));
      expect(screen.getByText("Configurar nova clínica")).toBeVisible();
    }
    expect(request).toHaveBeenCalledTimes(reason === "lost" ? 0 : 1);
  },
);

it("will not post for another account or trust a mismatched success", async () => {
  const intent = { pendingKey: crypto.randomUUID(), body: "{}" };
  const signal = new AbortController().signal;
  expect(await postClinic(clinic, intent, signal)).toEqual({ state: "retry" });
  expect(request).not.toHaveBeenCalled();
  request.mockResolvedValue(Response.json({ creator_user_id: clinic, clinic_id: user }, { status: 201 }));
  expect(await postClinic(user, intent, signal)).toEqual({ state: "retry" });
});

it("ignores late outcomes when verification unmounts the wizard and rejects a damaged frozen body", async () => {
  const late = Promise.withResolvers<Response>();
  request.mockReturnValue(late.promise);
  const page = render(<ClinicSetupPage />);
  await send();
  const frozen = loadDraft(user).draft;
  expect(location.hash).toBe("#confirmar-criacao");
  page.unmount();
  expect(request.mock.calls[0]![1].signal.aborted).toBe(true);
  await act(async () => late.resolve(success(201)));
  expect(loadDraft(user).draft.pendingKey).toBe(frozen.pendingKey);
  sessionStorage.setItem(key, JSON.stringify({ ...frozen, body: "{}" }));
  render(<ClinicSetupPage />);
  expect(router.replace).toHaveBeenCalledWith("/app/clinics#lost");
  expect(request).toHaveBeenCalledOnce();
});

it("shows only a safe support identifier on server failure", async () => {
  request.mockResolvedValue(Response.json({ error: {
    request_id: clinic, code: "internal_error", detail: "untrusted diagnostic",
  } }, { status: 500 }));
  await sendFromWizard();
  expect(screen.getByText(/Código de suporte/)).toHaveTextContent(clinic);
  expect(screen.queryByText(/untrusted/)).toBeNull();
  expect(screen.getByText("Tentar novamente")).toBeEnabled();
});

it("offers a fresh membership check when an authorized router transition stalls", () => {
  vi.useFakeTimers();
  const refreshAfterCreation = vi.fn();
  saveDraft(user, { ...initialDraft, committedClinicId: clinic });
  access.mockReturnValue({
    entry: { user: { id: user }, memberships: [{ clinic_id: clinic, role: "gestor" }] },
    refreshAfterCreation,
  });
  render(<ClinicSetupPage />);
  expect(router.replace).toHaveBeenCalledWith("/app/" + clinic + "/dashboard");
  act(() => vi.advanceTimersByTime(15000));
  fireEvent.click(screen.getByText("Tentar abrir novamente"));
  expect(refreshAfterCreation).toHaveBeenCalledOnce();
  expect(loadDraft(user).draft.committedClinicId).toBe(clinic);
  expect(request).not.toHaveBeenCalled();
});

it("limits unresolved creation review to the original account and clears it on logout", async () => {
  request.mockResolvedValue(new Response(null, { status: 401 }));
  auth.refreshSession.mockResolvedValue({ error: { status: 400 } });
  await sendFromWizard();
  cleanup();
  const destination = expiredDestination(location.pathname, location.hash);
  expect(destination).toBe("/app/clinics/new");
  history.replaceState(null, "", destination);
  expect(sessionStorage.getItem(key)).toBeNull();

  access.mockReturnValue({ entry: { user: { id: clinic }, memberships: [], clinic_creation: { allowed: true } } });
  render(<ClinicSetupPage />);
  expect(screen.getByLabelText("Nome da clínica")).toHaveValue("");
  cleanup();
  allow(true);
  render(<ClinicSetupPage />);
  expect(router.replace).toHaveBeenCalledWith("/app/clinics#lost");
  expect(screen.queryByLabelText("Nome da clínica")).toBeNull();
  cleanup();

  clearAccountState();
  render(<ClinicSetupPage />);
  expect(screen.getByLabelText("Nome da clínica")).toHaveValue("");
  expect(request).toHaveBeenCalledOnce();
});

it("falls back to a fixed review destination when the tab cannot retain an intent", () => {
  const blocked = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
  try {
    const path = "/app/clinics/new";
    expect(loginDestination(expiredDestination(path, "#confirmar-criacao"))).toBe("/app/clinics#lost");
    expect(expiredDestination(path, "#other")).toBe(path);
    expect(loginDestination("/app/clinics#lost/other")).toBe("/app");
  } finally {
    blocked.mockRestore();
  }
});

it("keeps a lost intent scoped to the verified account until review or logout", () => {
  clearAccountState();
  rememberReview(user, "lost");
  saveDraft(user, draft);
  expect(creationReviewReason(user, draft)).toBe("lost");
  expect(creationReviewReason(clinic, initialDraft)).toBeNull();
  acknowledgeCreationReview(user);
  expect(creationReviewReason(user, draft)).toBeNull();
  recordCreationConflict(user);
  saveDraft(user, null);
  expect(creationReviewReason(user, initialDraft)).toBe("idempotency_conflict");
  clearAccountState();
  expect(creationReviewReason(user, initialDraft)).toBeNull();
});

it("requires a same-account start for an editable draft and forgets it on exit and logout", () => {
  access.mockReturnValue({ entry: { user: { id: user }, memberships: [{ clinic_id: clinic }],
    clinic_creation: { allowed: true } } });
  const blocked = () => {
    router.replace.mockClear();
    render(<ClinicSetupPage />);
    expect(router.replace).toHaveBeenCalledWith("/app/clinics");
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByLabelText("Nome da clínica")).toBeNull();
    cleanup();
  };
  startSetup(clinic);
  blocked();
  startSetup(user);
  render(<ClinicSetupPage />);
  expect(finish()).toBeVisible();
  cleanup();
  endSetup();
  blocked();
  startSetup(user);
  clearAccountState();
  blocked();
});

it("blocks direct setup after a conflict until the same account acknowledges or logs out", async () => {
  request.mockResolvedValue(error(409, "idempotency_conflict"));
  await sendFromWizard();
  cleanup();
  router.replace.mockClear();
  history.replaceState(null, "", "/app/clinics/new");
  render(<ClinicSetupPage />);
  expect(screen.queryByLabelText("Nome da clínica")).toBeNull();
  expect(router.replace).toHaveBeenCalledWith("/app/clinics#idempotency_conflict");
  cleanup();

  access.mockReturnValue({ entry: { user: { id: clinic }, memberships: [], clinic_creation: { allowed: true } } });
  render(<ClinicSetupPage />);
  expect(screen.getByLabelText("Nome da clínica")).toHaveValue("");
  cleanup();
  allow(true);
  render(<ClinicsSelectorPage />);
  expect(screen.getByRole("alert")).toHaveTextContent("Esta solicitação já foi usada com outros dados.");
  expect(screen.queryByText("Configurar nova clínica")).toBeNull();
  cleanup();

  clearAccountState();
  render(<ClinicSetupPage />);
  expect(screen.getByLabelText("Nome da clínica")).toHaveValue("");
  expect(request).toHaveBeenCalledOnce();
});

it("retains conflict review in memory when tab storage rejects writes and ignores stale links after review", async () => {
  const blocked = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
  try {
    request.mockResolvedValue(error(409, "idempotency_conflict"));
    await sendFromWizard();
    cleanup();
    router.replace.mockClear();
    render(<ClinicSetupPage />);
    expect(router.replace).toHaveBeenCalledWith("/app/clinics#idempotency_conflict");
    cleanup();
    history.replaceState(null, "", "/app/clinics#idempotency_conflict");
    render(<ClinicsSelectorPage />);
    fireEvent.click(screen.getByText("Já conferi minhas clínicas"));
    cleanup();
    render(<ClinicsSelectorPage />);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText("Configurar nova clínica")).toBeVisible();
    expect(request).toHaveBeenCalledOnce();
  } finally {
    blocked.mockRestore();
    clearAccountState();
  }
});

it("restores a conflict only for the original account and clears history on review or logout", async () => {
  const blocked = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("full"); });
  const reload = async () => {
    vi.resetModules();
    return import("@/lib/workspace/onboarding");
  };
  try {
    const first = await reload();
    first.recordCreationConflict(user);
    history.replaceState({ router: true }, "", "/app/clinics#idempotency_conflict");
    first.syncConflictReview(user, true);
    const saved = history.state;
    expect(saved).toEqual({ router: true, [first.creationReviewKey]: user });

    const other = await reload();
    other.syncConflictReview(clinic, true);
    expect(other.creationReviewReason(clinic, initialDraft)).toBeNull();
    expect(history.state).toEqual({ router: true });

    history.replaceState(saved, "");
    const same = await reload();
    same.syncConflictReview(user, true);
    expect(same.creationReviewReason(user, initialDraft)).toBe("idempotency_conflict");
    same.acknowledgeCreationReview(user);
    expect(history.state).toEqual({ router: true });
    history.replaceState(saved, ""); // Back to an older entry in this document.
    same.syncConflictReview(user, true);
    expect(same.creationReviewReason(user, initialDraft)).toBeNull();

    same.recordCreationConflict(user);
    same.syncConflictReview(user, true);
    same.forgetDraftMemory();
    expect(history.state).toEqual({ router: true });
    expect(same.creationReviewReason(user, initialDraft)).toBeNull();
  } finally {
    blocked.mockRestore();
    clearAccountState();
  }
});
