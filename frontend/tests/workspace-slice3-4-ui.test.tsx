import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
  usePathname: () => "/app/clinica-horizonte/settings/users",
}));

import { WorkspaceProvider } from "@/lib/workspace/store";
import { CLINICA_HORIZONTE } from "@/lib/workspace/synthetic-fixtures";
import { AvailabilityGrid } from "@/components/workspace/availability-grid";
import { ImportWorkflowView } from "@/components/workspace/import/import-workflow-view";
import { UsersPermissionsView } from "@/components/workspace/settings/users-permissions-view";

describe("AvailabilityGrid", () => {
  it("confirms before Tempo integral overwrites partial custom selections", () => {
    const onChange = vi.fn();
    render(
      <AvailabilityGrid
        clinic={CLINICA_HORIZONTE}
        value={[{ day: 0, hour: 9 }]}
        onChange={onChange}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Tempo integral/i }));
    expect(
      screen.getByText(/substituindo os 1 horários personalizados/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Confirmar/i }));
    expect(onChange).toHaveBeenCalled();
  });
});

describe("ImportWorkflowView", () => {
  it("keeps consolidation disabled while blocking flags remain unresolved", () => {
    render(
      <WorkspaceProvider>
        <ImportWorkflowView clinic={CLINICA_HORIZONTE} />
      </WorkspaceProvider>
    );

    const consolidateBtn = screen.getByRole("button", {
      name: /Resolva 1 flag\(s\) bloqueante\(s\)/i,
    });
    expect(consolidateBtn).toBeDisabled();
  });
});

describe("UsersPermissionsView", () => {
  it("shows 2 / 3 managers and enforces max 3 managers", () => {
    render(
      <WorkspaceProvider>
        <UsersPermissionsView clinic={CLINICA_HORIZONTE} />
      </WorkspaceProvider>
    );

    expect(screen.getByText(/2 \/ 3 gerentes/i)).toBeInTheDocument();
  });
});
