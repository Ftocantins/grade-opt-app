import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { WorkspaceAccess, useWorkspaceAccess } from "@/lib/auth/workspace-access";
import ClinicSetupPage from "@/app/(workspace)/app/clinics/new/page";
import DashboardPage from "@/app/(workspace)/app/[clinicId]/dashboard/page";
import { initialDraft, saveDraft } from "@/lib/workspace/onboarding";
import { AppShell } from "@/components/workspace/app-shell";
import { getMe } from "@/lib/api/me";

const { auth, path, router } = vi.hoisted(() => ({
  auth: { getSession: vi.fn(), refreshSession: vi.fn(), signOut: vi.fn() },
  path: vi.fn(), router: { replace: vi.fn() },
}));
vi.mock("@/lib/auth/browser", () => ({ browserClient: () => ({ auth }) }));
vi.mock("next/navigation", () => ({ usePathname: path, useRouter: () => router }));

const api = "https://api.example.org";
const user = "11111111-1111-4111-8111-111111111111";
const clinic = "22222222-2222-4222-8222-222222222222";
const other = "33333333-3333-4333-8333-333333333333";
const pref = "gradeleve:active:" + user;
const session = (id = user, token = "first") => ({
  data: { session: { user: { id }, access_token: token, refresh_token: "private" } },
});
const entry = (id = user, ids = [clinic]) => ({
  user: { id, email: "ana@example.org", full_name: null },
  memberships: ids.map(clinic_id => ({
    clinic_id, clinic_name: "Alfa", role: "gerente", permissions: ["test"],
  })),
  clinic_creation: { allowed: true, remaining_clinics: 1 },
});
const request = vi.fn();
const mounted = vi.fn();
function Private() {
  const { entry, membership } = useWorkspaceAccess();
  mounted();
  return <div>{entry.user.id}/{membership?.clinic_id ?? "account"}</div>;
}
const view = () => <WorkspaceAccess><Private /></WorkspaceAccess>;

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_URL", api);
  vi.stubGlobal("fetch", request);
  auth.getSession.mockResolvedValue(session());
  path.mockReturnValue("/app/" + clinic + "/dashboard");
});
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
  sessionStorage.clear();
});

it("mounts only after an uncached bearer-only read and shares one pending check", async () => {
  const pending = Promise.withResolvers<Response>();
  request.mockReturnValue(pending.promise);
  render(view());
  fireEvent.focus(window);
  await waitFor(() => expect(request).toHaveBeenCalledOnce());
  expect(screen.getByRole("main")).toHaveAttribute("aria-busy", "true");
  expect(mounted).not.toHaveBeenCalled();
  expect(request).toHaveBeenCalledWith(api + "/me", {
    method: "GET", headers: { Authorization: "Bearer first", Accept: "application/json" },
    credentials: "omit", cache: "no-store", redirect: "error", referrerPolicy: "no-referrer",
    signal: expect.any(AbortSignal),
  });
  pending.resolve(Response.json(entry()));
  expect(await screen.findByText(user + "/" + clinic)).toBeInTheDocument();
});

it.each(["missing", "expired"])("does not mount for a %s session", async kind => {
  const expired = vi.fn();
  window.addEventListener("gradeleve:expired", expired);
  if (kind === "missing") auth.getSession.mockResolvedValue({ data: { session: null } });
  request.mockImplementation(() => Promise.resolve(new Response(null, { status: 401 })));
  auth.refreshSession.mockResolvedValue(session(user, "second"));
  render(view());
  await waitFor(() => expect(expired).toHaveBeenCalledOnce());
  expect(request).toHaveBeenCalledTimes(kind === "missing" ? 0 : 2);
  expect(auth.refreshSession).toHaveBeenCalledTimes(kind === "missing" ? 0 : 1);
  expect(mounted).not.toHaveBeenCalled();
  window.removeEventListener("gradeleve:expired", expired);
});

it("unmounts on focus and clears a revoked preference only for this account", async () => {
  sessionStorage.setItem(pref, clinic);
  sessionStorage.setItem("gradeleve:active:" + other, clinic);
  const pending = Promise.withResolvers<Response>();
  request.mockResolvedValueOnce(Response.json(entry())).mockReturnValueOnce(pending.promise);
  render(view());
  await screen.findByText(user + "/" + clinic);
  fireEvent.focus(window);
  expect(screen.queryByText(user + "/" + clinic)).toBeNull();
  pending.resolve(Response.json(entry(user, [])));
  expect(await screen.findByRole("alert")).toHaveTextContent("Clínica indisponível");
  expect(sessionStorage.getItem(pref)).toBeNull();
  expect(sessionStorage.getItem("gradeleve:active:" + other)).toBe(clinic);
  expect(screen.getByRole("link")).toHaveAttribute("href", "/app/clinics");
});

it("aborts old clinic reads and ignores late authentication errors", async () => {
  const pending = Promise.withResolvers<Response>();
  request.mockReturnValueOnce(pending.promise).mockResolvedValueOnce(Response.json(entry(user, [other])));
  const { rerender } = render(view());
  await waitFor(() => expect(request).toHaveBeenCalledOnce());
  path.mockReturnValue("/app/" + other + "/schedule");
  rerender(view());
  await screen.findByText(user + "/" + other);
  expect(request.mock.calls[0]![1].signal.aborted).toBe(true);
  await act(async () => pending.resolve(new Response(null, { status: 401 })));
  expect(auth.refreshSession).not.toHaveBeenCalled();
  expect(screen.getByText(user + "/" + other)).toBeInTheDocument();
});

it("keeps no account cache and rejects an earlier account's late response", async () => {
  path.mockReturnValue("/app");
  const pending = Promise.withResolvers<Response>();
  request.mockReturnValueOnce(pending.promise).mockResolvedValueOnce(Response.json(entry(other, [])));
  render(view());
  await waitFor(() => expect(request).toHaveBeenCalledOnce());
  auth.getSession.mockResolvedValue(session(other, "other-token"));
  fireEvent(window, new Event("gradeleve:signed-in"));
  await screen.findByText(other + "/account");
  await act(async () => pending.resolve(Response.json(entry())));
  expect(screen.queryByText(user + "/account")).toBeNull();
  expect(request.mock.calls[1]![1].headers.Authorization).toBe("Bearer other-token");
});

it.each([entry(other), {}, { ...entry(), memberships: [{ role: "gestor" }] }])(
  "fails closed for malformed or mismatched account data", async payload => {
    request.mockResolvedValue(Response.json(payload));
    render(view());
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível verificar");
    expect(mounted).not.toHaveBeenCalled();
  },
);

it("retries outages manually without logging out or showing fixtures", async () => {
  request.mockResolvedValueOnce(new Response(null, { status: 503 })).mockResolvedValueOnce(Response.json(entry()));
  render(view());
  fireEvent.click(await screen.findByText("Tentar novamente"));
  expect(mounted).not.toHaveBeenCalled();
  await screen.findByText(user + "/" + clinic);
  expect(auth.signOut).not.toHaveBeenCalled();
  expect(auth.refreshSession).not.toHaveBeenCalled();
});

it("times out a stalled request and respects rate limits on focus", async () => {
  vi.useFakeTimers();
  request.mockReturnValueOnce(new Promise(() => {}))
    .mockResolvedValueOnce(new Response(null, { status: 429, headers: { "Retry-After": "3" } }));
  render(view());
  await act(async () => { await vi.advanceTimersByTimeAsync(15000); });
  expect(request.mock.calls[0]![1].signal.aborted).toBe(true);
  await act(async () => fireEvent.click(screen.getByText("Tentar novamente")));
  fireEvent.focus(window);
  expect(screen.getByText(/em 3 s/)).toBeDisabled();
  expect(request).toHaveBeenCalledTimes(2);
});

it.each(["", "http://example.org", "https://api.example.org/path", "https://someone@api.example.org"])(
  "withholds credentials for invalid API origin %s", async value => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", value);
    expect(await getMe(new AbortController().signal)).toEqual({ state: "unavailable" });
    expect(request).not.toHaveBeenCalled();
  },
);

it("rechecks access when the same account signs in again", async () => {
  request.mockResolvedValueOnce(Response.json(entry())).mockResolvedValueOnce(Response.json(entry(user, [])));
  render(view());
  await screen.findByText(user + "/" + clinic);
  fireEvent(window, new Event("gradeleve:signed-in"));
  expect(screen.queryByText(user + "/" + clinic)).toBeNull();
  expect(await screen.findByRole("alert")).toHaveTextContent("Clínica indisponível");
});

it.each(["not-a-uuid", other])("rejects an unauthorized clinic path %s", async id => {
  path.mockReturnValue("/app/" + id + "/schedule");
  request.mockResolvedValue(Response.json(entry()));
  render(view());
  expect(await screen.findByRole("alert")).toHaveTextContent("Clínica indisponível");
  expect(mounted).not.toHaveBeenCalled();
});

it("keeps the prior account unmounted across a hidden tab and a restored page", async () => {
  request.mockResolvedValueOnce(Response.json(entry())).mockResolvedValueOnce(Response.json(entry(other)));
  render(view());
  await screen.findByText(user + "/" + clinic);
  fireEvent(window, new PageTransitionEvent("pagehide", { persisted: true }));
  expect(screen.queryByText(user + "/" + clinic)).toBeNull();
  auth.getSession.mockResolvedValue(session(other, "different"));
  fireEvent(window, new PageTransitionEvent("pageshow", { persisted: true }));
  await screen.findByText(other + "/" + clinic);
  expect(screen.queryByText(user + "/" + clinic)).toBeNull();
});

it("keeps the verified switch when a stale response still grants the old clinic and creation", async () => {
  const stale = Promise.withResolvers<Response>();
  const latest = entry(user, [other]);
  latest.memberships[0]!.clinic_name = "Beta";
  latest.clinic_creation = { allowed: false, remaining_clinics: 0 };
  request.mockResolvedValueOnce(Response.json(entry(user, [clinic, other])))
    .mockReturnValueOnce(stale.promise)
    .mockResolvedValueOnce(Response.json(latest));
  const shell = <WorkspaceAccess><AppShell>Agenda atual</AppShell></WorkspaceAccess>;
  path.mockReturnValue("/app/" + clinic + "/schedule");
  const { rerender } = render(shell);
  await screen.findByText("Agenda atual");
  expect(sessionStorage.getItem(pref)).toBe(clinic);
  fireEvent.focus(window);
  await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
  path.mockReturnValue("/app/" + other + "/schedule");
  rerender(<WorkspaceAccess><AppShell>Nova agenda</AppShell></WorkspaceAccess>);
  await screen.findByText("Nova agenda");
  expect(request.mock.calls[1]![1].signal.aborted).toBe(true);
  await act(async () => stale.resolve(Response.json(entry())));
  fireEvent.click(screen.getByText("Opções da clínica"));
  expect(screen.getByText("Beta")).toBeVisible();
  expect(screen.queryByText(/Alfa|Configurar nova clínica/)).toBeNull();
  expect(sessionStorage.getItem(pref)).toBe(other);
});

it.each(["", clinic])("clears stale selector preference %s only after verification", async selected => {
  path.mockReturnValue("/app/clinics");
  sessionStorage.setItem(pref, selected);
  const pending = Promise.withResolvers<Response>();
  request.mockReturnValue(pending.promise);
  render(view());
  expect(screen.getByRole("status")).toHaveTextContent("Carregando clínicas…");
  expect(screen.queryByRole("link")).toBeNull();
  expect(mounted).not.toHaveBeenCalled();
  expect(sessionStorage.getItem(pref)).toBe(selected);
  pending.resolve(Response.json(entry(user, [other])));
  await screen.findByText(user + "/account");
  expect(sessionStorage.getItem(pref)).toBeNull();
});

it("recovers a committed clinic by GET alone and clears the marker on authorized arrival", async () => {
  path.mockReturnValue("/app/clinics/new");
  const key = "gradeleve-onboarding-draft-v2:" + user;
  saveDraft(user, {
    ...initialDraft, step: 2, form: {
      ...initialDraft.form, name: "Alfa", contact_email: "ana@example.org",
      operating_hours: [{ weekday: 1, start: "08:00", end: "12:00" }],
    },
  });
  const verified = entry();
  verified.memberships[0]!.role = "gestor";
  verified.clinic_creation = { allowed: false, remaining_clinics: 0 };
  request.mockResolvedValueOnce(Response.json(entry(user, [])))
    .mockResolvedValueOnce(Response.json({ clinic_id: clinic, creator_user_id: user }, { status: 201 }))
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json(verified))
    .mockResolvedValueOnce(Response.json(verified));
  const page = render(<WorkspaceAccess><ClinicSetupPage /></WorkspaceAccess>);
  fireEvent.click(await screen.findByText("Concluir e abrir dashboard"));
  const retry = await screen.findByText("Tentar abrir novamente");
  expect(screen.getByRole("alert")).toHaveTextContent("Clínica criada.");
  expect(sessionStorage.getItem(pref)).toBeNull();
  expect(router.replace).not.toHaveBeenCalled();
  fireEvent.click(retry);
  const target = "/app/" + clinic + "/dashboard";
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith(target));
  expect(sessionStorage.getItem(pref)).toBe(clinic);
  expect(JSON.parse(sessionStorage.getItem(key)!)).toEqual({ committedClinicId: clinic });
  path.mockReturnValue(target);
  page.rerender(<WorkspaceAccess><AppShell><DashboardPage /></AppShell></WorkspaceAccess>);
  expect(await screen.findByText("Sua clínica foi criada. Ainda não há atendimentos.")).toBeVisible();
  expect(screen.getByText("Alfa")).toBeVisible();
  expect(screen.getByRole("link", { name: "Agenda" })).toHaveAttribute("href", "/app/" + clinic + "/schedule");
  expect(screen.queryByText(/Pendências|Horas vagas|Profissional 1/)).toBeNull();
  expect(sessionStorage.getItem(key)).toBeNull();
  expect(request.mock.calls.map(([url, init]) => [url, init.method])).toEqual([
    [api + "/me", "GET"], [api + "/clinics", "POST"], [api + "/me", "GET"],
    [api + "/me", "GET"], [api + "/me", "GET"],
  ]);
});

it("denies a revoked committed result without selecting another membership", async () => {
  path.mockReturnValue("/app/clinics/new");
  saveDraft(user, { ...initialDraft, committedClinicId: clinic });
  sessionStorage.setItem(pref, other);
  request.mockResolvedValueOnce(Response.json(entry(user, [other])));
  render(<WorkspaceAccess><ClinicSetupPage /></WorkspaceAccess>);
  expect(await screen.findByRole("alert")).toHaveTextContent("Clínica indisponível para esta conta.");
  expect(screen.queryByText("Alfa")).toBeNull();
  expect(sessionStorage.getItem(pref)).toBe(other);
  expect(router.replace).not.toHaveBeenCalled();
  expect(request).toHaveBeenCalledOnce();
});
