import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { SavingsCalculator } from "@/components/marketing/savings-calculator";
import { InteractiveScheduleChapter } from "@/components/marketing/product-preview";
import { FaqAccordion } from "@/components/marketing/faq-accordion";
import { LANDING_FAQ_ITEMS } from "@/lib/content/landing";

describe("SavingsCalculator", () => {
  it("starts in empty state and computes the synthetic example when filled", () => {
    render(<SavingsCalculator variant="embedded" />);
    expect(
      screen.getByText(/Informe os dados para simular/i)
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Preencher exemplo ilustrativo/i })
    );

    expect(
      screen.getByText("Horas administrativas potencialmente liberadas por mês")
        .nextElementSibling
    ).toHaveTextContent("10 h/mês");
    expect(
      screen.getByText("Estimativa bruta mensal").nextElementSibling
    ).toHaveTextContent("500,00");
  });

  it("shows validation error when scenario hours exceed current hours", () => {
    render(<SavingsCalculator variant="embedded" />);

    fireEvent.change(
      screen.getByLabelText(/Horas mensais dedicadas à gestão de agendas/i),
      { target: { value: "20" } }
    );
    fireEvent.change(
      screen.getByLabelText(/Horas mensais em um cenário alternativo/i),
      { target: { value: "30" } }
    );
    fireEvent.change(
      screen.getByLabelText(/Custo administrativo por hora/i),
      { target: { value: "50" } }
    );
    fireEvent.click(
      screen.getByRole("button", { name: /Calcular cenário/i })
    );

    expect(
      screen.getByText(/não podem exceder as horas mensais atuais/i)
    ).toBeInTheDocument();
  });
});

describe("InteractiveScheduleChapter", () => {
  it("switches schedule perspectives via tab clicks and arrow keys", () => {
    render(<InteractiveScheduleChapter />);

    const clinicaTab = screen.getByRole("tab", { name: "Clínica" });
    const profTab = screen.getByRole("tab", { name: "Profissional" });

    expect(clinicaTab).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(clinicaTab, { key: "ArrowRight" });
    expect(profTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText(/Agenda por profissional/i)).toBeInTheDocument();
  });
});

describe("FaqAccordion", () => {
  it("renders landing FAQ items using native details/summary", () => {
    render(<FaqAccordion items={LANDING_FAQ_ITEMS} ariaLabel="FAQ" />);
    expect(
      screen.getByText(/Para quais clínicas o GradeLeve foi pensado\?/i)
    ).toBeInTheDocument();
  });
});
