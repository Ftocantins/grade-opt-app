import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
}));
import { WorkspaceProvider } from "@/lib/workspace/store";
import {
  CLINICA_HORIZONTE,
  CLINICA_NOVA,
} from "@/lib/workspace/synthetic-fixtures";
import { DashboardView } from "@/components/workspace/dashboard-view";
import { ScheduleGrid } from "@/components/workspace/schedule/schedule-grid";
import { ScheduleSidePanel } from "@/components/workspace/schedule/schedule-side-panel";
import { OnboardingWizard } from "@/components/workspace/onboarding-wizard";

describe("DashboardView", () => {
  it("renders adaptive empty state for newly configured clinic", () => {
    render(
      <WorkspaceProvider>
        <DashboardView clinic={CLINICA_NOVA} />
      </WorkspaceProvider>
    );
    expect(
      screen.getByText(/Sua estrutura base está pronta/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Sem base calculável de ocupação ou horas vagas/i)).toBeInTheDocument();
  });

  it("renders KPIs and pending items for active clinic", () => {
    render(
      <WorkspaceProvider>
        <DashboardView clinic={CLINICA_HORIZONTE} />
      </WorkspaceProvider>
    );
    expect(screen.getByText(/Horas vagas planejadas/i)).toBeInTheDocument();
    expect(screen.getByText(/Pendências e aprovações/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Sobreposição para Profissional 1/i)
    ).toBeInTheDocument();
  });
});

describe("ScheduleGrid & SidePanel", () => {
  it("supports keyboard arrow switching on perspective tabs", () => {
    let view = "clinica" as "clinica" | "profissional" | "paciente" | "especialidade";
    render(
      <WorkspaceProvider>
        <ScheduleGrid
          clinic={CLINICA_HORIZONTE}
          viewMode={view}
          selectedEntityId=""
          selection={{ type: "none" }}
          onChangeView={(next) => {
            view = next;
          }}
          onChangeEntity={() => {}}
          onSelectAppointment={() => {}}
          onSelectSlot={() => {}}
          onDropMove={() => {}}
          dropError={null}
          onDismissDropError={() => {}}
          sidePanel={
            <ScheduleSidePanel
              clinic={CLINICA_HORIZONTE}
              selection={{ type: "none" }}
              onSelectAppointment={() => {}}
              onClearSelection={() => {}}
              onAnnounce={() => {}}
              onStartManualAtDefault={() => {}}
            />
          }
        />
      </WorkspaceProvider>
    );

    const clinicaTab = screen.getByRole("tab", { name: "Clínica" });
    expect(clinicaTab).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(clinicaTab, { key: "ArrowRight" });
    expect(view).toBe("profissional");
  });
});

describe("OnboardingWizard", () => {
  it("validates Step 1 and advances to Step 2 with zero patient/professional fields", () => {
    render(
      <WorkspaceProvider>
        <OnboardingWizard />
      </WorkspaceProvider>
    );

    fireEvent.change(screen.getByLabelText(/Nome da clínica/i), {
      target: { value: "Clínica Teste" },
    });
    fireEvent.change(screen.getByLabelText(/E-mail de contato/i), {
      target: { value: "contato@teste.exemplo" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /Continuar para funcionamento/i })
    );

    expect(
      screen.getByText(/Dias e horários de funcionamento/i)
    ).toBeInTheDocument();
  });
});
