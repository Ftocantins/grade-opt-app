import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import ClinicSetupPage from "@/app/(workspace)/app/clinics/new/page";
import { clearAccountState, watchSession } from "@/lib/auth/session";
import { emptyForm, initialDraft, validateIdentity } from "@/lib/workspace/onboarding";

const { access, onAuthStateChange } = vi.hoisted(() => ({
  access: vi.fn(), onAuthStateChange: vi.fn(),
}));
vi.mock("@/lib/auth/browser", () => ({ browserClient: () => ({ auth: { onAuthStateChange } }) }));
vi.mock("@/lib/auth/workspace-access", () => ({ useWorkspaceAccess: access }));

const key = "gradeleve-onboarding-draft-v2:A";
function setup(id = "A", allowed = true) {
  access.mockReturnValue({ entry: { user: { id }, memberships: [], clinic_creation: { allowed } } });
  return <ClinicSetupPage />;
}
const field = (name: RegExp) => screen.getByLabelText(name);
const change = (name: RegExp, value: string) => fireEvent.change(field(name), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const advance = () => click("Continuar para funcionamento");

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  clearAccountState();
  sessionStorage.clear();
});

it("restores the step and identity on reload, preserves Back and clears on discard", () => {
  const page = render(setup());
  expect(screen.getByRole("link", { name: /Voltar/ })).toHaveAttribute("href", "/app/clinics");
  expect(field(/Fuso horário/)).toHaveValue("America/Sao_Paulo");
  const list = (field(/Fuso horário/) as HTMLInputElement).list!;
  expect(Array.from(list.options, option => option.value)).toContain("Europe/Paris");
  change(/Nome da clínica/, "  Alfa  ");
  change(/Endereço/, "Rua A");
  change(/E-mail de contato/, "Ana@EXAMPLE.org");
  change(/E-mail institucional/, "Ana@EXAMPLE.org");
  change(/Número de profissionais/, "200");
  change(/Fuso horário/, "Europe/Paris");
  advance();
  expect(screen.getByText("Dias e horários de funcionamento")).toHaveFocus();
  const draft = JSON.parse(sessionStorage.getItem(key)!);
  expect(draft).toEqual({ step: 2, pendingKey: null, committedClinicId: null, targetDays: [0, 1, 2, 3, 4, 5, 6], form: {
    operating_hours: [],
    name: "  Alfa  ", address: "Rua A", contact_email: "Ana@EXAMPLE.org",
    institutional_email: "Ana@EXAMPLE.org", professional_count_estimate: "200", timezone: "Europe/Paris",
  } });
  expect(validateIdentity(draft.form).identity).toEqual({
    name: "Alfa", address: "Rua A", contact_email: "Ana@example.org",
    institutional_email: "Ana@example.org", professional_count_estimate: 200, timezone: "Europe/Paris",
  });
  page.unmount();
  render(setup());
  expect(screen.getByText("Etapa 2 de 2")).toBeVisible();
  fireEvent.click(screen.getByText("Voltar", { selector: "button" }));
  expect(screen.getByText("Dados da clínica")).toHaveFocus();
  expect(field(/Nome da clínica/)).toHaveValue("  Alfa  ");
  expect(field(/Número de profissionais/)).toHaveValue("200");
  expect(field(/Fuso horário/)).toHaveValue("Europe/Paris");
  click("Descartar rascunho");
  expect(sessionStorage.getItem(key)).toBeNull();
  expect(field(/Nome da clínica/)).toHaveValue("");
});

it("allows blank optional fields and handles typing, arrows and bounded controls", () => {
  expect(validateIdentity(emptyForm).identity).toMatchObject({
    address: null, institutional_email: null, professional_count_estimate: null,
  });
  render(setup());
  const count = screen.getByRole("spinbutton");
  change(/Número de profissionais/, "0");
  expect(validateIdentity(JSON.parse(sessionStorage.getItem(key)!).form).identity.professional_count_estimate).toBe(0);
  fireEvent.keyDown(count, { key: "ArrowDown" });
  expect(count).toHaveValue("0");
  fireEvent.keyDown(count, { key: "ArrowUp" });
  expect(count).toHaveValue("1");
  change(/Número de profissionais/, "199");
  click("Aumentar número de profissionais");
  fireEvent.keyDown(count, { key: "ArrowUp" });
  expect(count).toHaveValue("200");
  click("Diminuir número de profissionais");
  expect(count).toHaveValue("199");
});

it("summarizes errors, focuses the earliest field and rejects offsets and invalid estimates", () => {
  render(setup());
  change(/Nome da clínica/, "a".repeat(121));
  change(/Endereço/, "a".repeat(301));
  change(/E-mail de contato/, "a@");
  change(/E-mail institucional/, "a..b@example.org");
  change(/Fuso horário/, "+03:00");
  change(/Número de profissionais/, "-1");
  advance();
  expect(screen.getByRole("alert").querySelectorAll("a")).toHaveLength(6);
  expect(field(/Nome da clínica/)).toHaveFocus();
  expect(field(/Fuso horário/)).toHaveAccessibleDescription("Selecione um fuso horário da lista.");
  for (const value of ["-1", "201", "1.5", "1e2"]) {
    change(/Número de profissionais/, value);
    advance();
    expect(screen.getByRole("spinbutton")).toHaveAccessibleDescription("Informe um número inteiro de 0 a 200.");
  }
  expect(screen.queryByText("Etapa 2 de 2")).toBeNull();
});

it("ignores unscoped, malformed and invalid step-two drafts and isolates accounts", () => {
  const raw = JSON.stringify({ ...initialDraft, form: { ...emptyForm, name: "Antiga" } });
  sessionStorage.setItem("gradeleve-onboarding-draft-v1", raw);
  sessionStorage.setItem("gradeleve-onboarding-draft-v2", raw);
  sessionStorage.setItem(key, "{");
  onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } });
  const stop = watchSession(vi.fn());
  const notify = onAuthStateChange.mock.calls[0]![0];
  notify("INITIAL_SESSION", { user: { id: "A" } });
  const page = render(setup());
  expect(field(/Nome da clínica/)).toHaveValue("");
  change(/Nome da clínica/, "Alfa");
  notify("SIGNED_IN", { user: { id: "B" } });
  stop();
  expect(sessionStorage.getItem(key)).toBeNull();
  sessionStorage.setItem("gradeleve-onboarding-draft-v2:B", JSON.stringify({ ...initialDraft, step: 2 }));
  page.rerender(setup("B"));
  expect(field(/Nome da clínica/)).toHaveValue("");
  page.rerender(setup("A", false));
  expect(screen.queryByLabelText(/Nome da clínica/)).toBeNull();
});

it("retains edits across access rechecks with blocked storage and forgets them on logout", () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw Error(); });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw Error(); });
  const page = render(setup());
  expect(screen.getByRole("status")).toHaveTextContent("O rascunho ficará disponível apenas nesta página.");
  change(/Nome da clínica/, "Alfa");
  page.unmount();
  const resumed = render(setup());
  expect(field(/Nome da clínica/)).toHaveValue("Alfa");
  resumed.unmount();
  clearAccountState();
  render(setup());
  expect(field(/Nome da clínica/)).toHaveValue("");
});
