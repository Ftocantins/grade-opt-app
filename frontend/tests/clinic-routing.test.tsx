import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { Membership, WorkspaceEntry } from "@/lib/api/me";
import { destination, entryDestination, loginDestination } from "@/lib/workspace/routing";
import AppEntryPage from "@/app/(workspace)/app/page";
import ClinicsSelectorPage from "@/app/(workspace)/app/clinics/page";
import ClinicSetupPage from "@/app/(workspace)/app/clinics/new/page";
import { AppShell } from "@/components/workspace/app-shell";

const { replace, path, access } = vi.hoisted(() => ({
  replace: vi.fn(), path: vi.fn(), access: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }), usePathname: path }));
vi.mock("@/lib/auth/workspace-access", () => ({ useWorkspaceAccess: access }));

const owner: Membership = {
  clinic_id: "11111111-1111-4111-8111-111111111111", clinic_name: "Alfa", role: "gestor", permissions: [],
};
const manager: Membership = {
  clinic_id: "22222222-2222-4222-8222-222222222222", clinic_name: "Beta", role: "gerente", permissions: [],
};
const user = { id: "33333333-3333-4333-8333-333333333333", email: "ana@example.org", full_name: null };
const key = "gradeleve:active:" + user.id;
const alpha = "/app/" + owner.clinic_id;
const beta = "/app/" + manager.clinic_id;
function account(memberships: Membership[], capacity = 0): WorkspaceEntry {
  return { user, memberships, clinic_creation: { allowed: capacity > 0, remaining_clinics: capacity } };
}

beforeEach(() => {
  access.mockReturnValue({ entry: account([owner, manager]), membership: owner });
  path.mockReturnValue(alpha);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  sessionStorage.clear();
});

it.each([
  { links: [], expected: "/app/clinics" },
  { links: [owner], expected: alpha + "/dashboard" },
  { links: [manager], expected: beta + "/schedule" },
  { links: [owner, manager], expected: "/app/clinics" },
])("resolves fresh entry to $expected", ({ links, expected }) => {
  access.mockReturnValue({ entry: account(links), membership: null });
  render(<AppEntryPage />);
  expect(replace).toHaveBeenCalledWith(expected);
});

it("honors only a valid account-scoped preference for multiple clinics", () => {
  const entry = account([owner, manager]);
  sessionStorage.setItem("gradeleve:active:other", manager.clinic_id);
  sessionStorage.setItem(key, "revoked");
  expect(entryDestination(entry)).toBe("/app/clinics");
  sessionStorage.setItem(key, manager.clinic_id);
  expect(entryDestination(entry)).toBe(beta + "/schedule");
  expect(entryDestination(account([owner]))).toBe(alpha + "/dashboard");
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw Error(); });
  expect(entryDestination(entry)).toBe("/app/clinics");
});

it.each([0, 1])("gates the setup handoff by capacity %i", capacity => {
  access.mockReturnValue({ entry: account([], capacity), membership: null });
  const { rerender } = render(<ClinicsSelectorPage />);
  expect(screen.getByText("Você ainda não tem uma clínica.")).toBeInTheDocument();
  const setup = screen.queryByRole("link", { name: "Configurar nova clínica" });
  if (capacity) expect(setup).toHaveAttribute("href", "/app/clinics/new");
  else expect(setup).toBeNull();
  rerender(<ClinicSetupPage />);
  if (capacity) expect(screen.getByLabelText("Nome da clínica")).toBeVisible();
  else {
    expect(screen.getByRole("status")).toHaveTextContent("Criação de clínica indisponível.");
    expect(screen.queryByLabelText("Nome da clínica")).toBeNull();
  }
  expect(replace).not.toHaveBeenCalled();
});

it("keeps the selector accessible with one clinic and links by verified role", () => {
  sessionStorage.setItem(key, owner.clinic_id);
  access.mockReturnValue({ entry: account([manager]), membership: null });
  render(<ClinicsSelectorPage />);
  expect(screen.getByRole("link", { name: "Abrir clínica Beta Gerente" })).toHaveAttribute("href", beta + "/schedule");
  expect(screen.getByRole("main")).toHaveAttribute("id", "conteudo-principal");
  expect(screen.queryByText("Alfa")).toBeNull();
  expect(replace).not.toHaveBeenCalled();
});

it("resolves the bare clinic and retains authorized deep links over preferences", () => {
  sessionStorage.setItem(key, manager.clinic_id);
  const { rerender } = render(<AppShell>Private</AppShell>);
  expect(replace).toHaveBeenCalledWith(alpha + "/dashboard");
  expect(screen.queryByText("Private")).toBeNull();
  path.mockReturnValue(alpha + "/schedule");
  rerender(<AppShell>Agenda atual</AppShell>);
  expect(replace).toHaveBeenCalledOnce();
  expect(screen.getByText("Agenda atual")).toBeInTheDocument();
  expect(sessionStorage.getItem(key)).toBe(owner.clinic_id);
  expect(screen.getByRole("link", { name: /Beta/ })).toHaveAttribute("href", beta + "/schedule");
});

it("drops nested entity paths and falls back to the permitted home for a switch", () => {
  path.mockReturnValue(alpha + "/patients/old");
  render(<AppShell>Pacientes</AppShell>);
  expect(screen.getByRole("link", { name: /Beta/ })).toHaveAttribute("href", beta + "/schedule");
  expect(destination(owner, "patients")).toBe(alpha + "/patients");
  expect(destination(manager, "dashboard")).toBe(beta + "/schedule");
  expect(destination(owner, "patients/old?tab=1#old")).toBe(alpha + "/dashboard");
});

it("keeps a denied section unmounted without clearing a valid selection", () => {
  sessionStorage.setItem(key, owner.clinic_id);
  access.mockReturnValue({ entry: account([manager, owner]), membership: manager });
  path.mockReturnValue(beta + "/dashboard");
  render(<AppShell>Private</AppShell>);
  expect(screen.getByRole("alert")).toHaveTextContent("Acesso indisponível.");
  expect(screen.queryByText("Private")).toBeNull();
  expect(screen.queryByText("Dashboard")).toBeNull();
  expect(screen.getByRole("link", { name: "Agenda" })).toHaveAttribute("href", beta + "/schedule");
  expect(sessionStorage.getItem(key)).toBe(owner.clinic_id);
});

it("allows internal login destinations only", () => {
  for (const valid of [alpha, beta + "/schedule", "/app/clinics", "/app/clinics/new", alpha + "/settings/users"]) {
    expect(loginDestination(valid)).toBe(valid);
  }
  for (const invalid of ["//evil.example", "https://evil.example", "/app/../login", alpha + "/constructor",
    alpha + "/dashboard?role=gestor", alpha + "/schedule#old", beta + "/%2f%2fexample.org"]) {
    expect(loginDestination(invalid)).toBe("/app");
  }
});

it.each([0, 2])("shows role homes and direct Agenda links with %i slots left", capacity => {
  const enriched = { ...owner, patient_count: 812, professional_count: 374 };
  access.mockReturnValue({ entry: account([enriched, manager], capacity), membership: null });
  render(<ClinicsSelectorPage />);
  const cards = within(screen.getByRole("list", { name: "Minhas clínicas" }));
  expect(cards.getAllByRole("heading").map(h => h.textContent)).toEqual(["Alfa", "Beta"]);
  expect(cards.getByRole("link", { name: "Abrir clínica Alfa Gestor" })).toHaveAttribute("href", alpha + "/dashboard");
  expect(cards.getByRole("link", { name: "Abrir clínica Beta Gerente" })).toHaveAttribute("href", beta + "/schedule");
  expect(cards.getByRole("link", { name: "Agenda de Alfa" })).toHaveAttribute("href", alpha + "/schedule");
  expect(cards.getByRole("link", { name: "Agenda de Beta" })).toHaveAttribute("href", beta + "/schedule");
  expect(cards.queryByText(/812|374|pacientes|profissionais/i)).toBeNull();
  const setup = screen.queryByRole("link", { name: "Configurar nova clínica" });
  if (capacity) expect(setup).toHaveAttribute("href", "/app/clinics/new");
  else expect(setup).toBeNull();
});

it("switches from Gerente to Gestor keeping Agenda and dismisses without switching", () => {
  path.mockReturnValue(beta + "/schedule");
  access.mockReturnValue({ entry: account([manager, owner], 1), membership: manager });
  render(<AppShell>Conteúdo</AppShell>);
  const trigger = screen.getByText("Trocar de clínica");
  const menu = trigger.closest("details")!;
  fireEvent.click(trigger);
  expect(menu.open).toBe(true);
  const links = within(menu);
  expect(links.getByText(/Beta · Gerente/)).toHaveAttribute("aria-current", "true");
  const target = links.getByRole("link", { name: "Alfa · Gestor" });
  expect(target).toHaveAttribute("href", alpha + "/schedule");
  expect(links.getByRole("link", { name: "Ver todas as clínicas" })).toHaveAttribute("href", "/app/clinics");
  expect(links.getByRole("link", { name: "Configurar nova clínica" })).toHaveAttribute("href", "/app/clinics/new");
  target.focus();
  fireEvent.keyDown(target, { key: "Escape" });
  expect(menu.open).toBe(false);
  expect(trigger).toHaveFocus();
  fireEvent.click(trigger);
  fireEvent.pointerDown(document.body);
  expect(menu.open).toBe(false);
  expect(sessionStorage.getItem(key)).toBe(manager.clinic_id);
});

it("keeps selector access with one clinic and no remaining allowance", () => {
  path.mockReturnValue(alpha + "/dashboard");
  access.mockReturnValue({ entry: account([owner]), membership: owner });
  render(<AppShell>Conteúdo</AppShell>);
  fireEvent.click(screen.getByText("Opções da clínica"));
  expect(screen.getByRole("link", { name: "Ver todas as clínicas" })).toBeVisible();
  expect(screen.queryByRole("link", { name: "Configurar nova clínica" })).toBeNull();
});
