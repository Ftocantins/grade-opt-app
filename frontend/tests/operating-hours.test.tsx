import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { OnboardingWizard } from "@/components/workspace/onboarding-wizard";
import { initialDraft, loadDraft, saveDraft } from "@/lib/workspace/onboarding";
import { hours, intervals, restoreHours, week } from "@/lib/workspace/operating-hours";

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

function openHours() {
  saveDraft("A", {
    ...initialDraft, step: 2,
    form: { ...initialDraft.form, name: "Teste", contact_email: "teste@example.org" },
  });
  return render(<OnboardingWizard userId="A" />);
}

const saved = () => loadDraft("A").draft.form.operating_hours;
const click = (label: string) => fireEvent.click(screen.getByText(label));

it("starts with 91 empty cells and every day targeted", () => {
  openHours();
  const table = within(screen.getByRole("table"));
  expect(table.getAllByRole("button", { pressed: false, hidden: true })).toHaveLength(91);
  expect(screen.getByText(/Selecione pelo menos/)).toBeVisible();
  expect(screen.getByText("Limpar")).toBeDisabled();
  expect(loadDraft("A").draft.targetDays).toEqual(week);
});

it("applies additive presets and keeps shortcut targets separate from hours", () => {
  const page = openHours();
  click("Seg–Sex");
  click("Manhã");
  click("Tarde");
  click("Manhã");
  const workdays = [1, 2, 3, 4, 5].flatMap(weekday => [
    { weekday, start: "08:00", end: "12:00" },
    { weekday, start: "13:00", end: "18:00" },
  ]);
  expect(saved()).toEqual(workdays);
  fireEvent.click(screen.getByLabelText("Domingo"));
  expect(saved()).toEqual(workdays);
  page.unmount();
  render(<OnboardingWizard userId="A" />);
  expect(loadDraft("A").draft.targetDays).toEqual([0, 1, 2, 3, 4, 6]);
  click("Dia inteiro");
  expect(saved().map(row => row.weekday)).toEqual([1, 2, 3, 4, 5, 7]);
  click("Limpar");
  click("Seg–Dom");
  click("Manhã");
  expect(saved()).toEqual(week.map(day => ({ weekday: day + 1, start: "08:00", end: "12:00" })));
});

it("merges adjacent cells per ISO weekday, preserves gaps and leaves closed days out", () => {
  const page = openHours();
  const cell = (name: string) => screen.getByLabelText(name);
  const noon = cell("Domingo 12:00–13:00");
  fireEvent.pointerEnter(noon);
  expect(saved()).toEqual([]);
  fireEvent.click(noon);
  fireEvent.click(cell("Domingo 11:00–12:00"));
  fireEvent.click(cell("Segunda-feira 19:00–20:00"));
  fireEvent.click(cell("Domingo 14:00–15:00"));
  expect(saved()).toEqual([
    { weekday: 1, start: "19:00", end: "20:00" },
    { weekday: 7, start: "11:00", end: "13:00" },
    { weekday: 7, start: "14:00", end: "15:00" },
  ]);
  page.unmount();
  render(<OnboardingWizard userId="A" />);
  expect(cell("Domingo 12:00–13:00")).toHaveAttribute("aria-pressed", "true");
  expect(cell("Domingo 13:00–14:00")).toHaveAttribute("aria-pressed", "false");
});

it("normalizes 91 cells and rejects invalid stored boundaries", () => {
  const all = week.flatMap(day => hours.map(hour => ({ day, hour })));
  expect(intervals(all.reverse())).toEqual(week.map(day => ({ weekday: day + 1, start: "07:00", end: "20:00" })));
  for (const row of [
    { weekday: 0, start: "07:00", end: "08:00" },
    { weekday: 1, start: "07:30", end: "08:00" },
    { weekday: 1, start: "07:00", end: "21:00" },
    { weekday: 1, start: "09:00", end: "08:00" },
  ]) expect(restoreHours([row])).toEqual([]);
});
