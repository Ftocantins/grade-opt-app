import { describe, expect, it } from "vitest";
import {
  CLINICA_HORIZONTE,
  CLINICA_NOVA,
} from "@/lib/workspace/synthetic-fixtures";
import {
  validateAppointmentMove,
  validateNewManualAppointment,
  validateProposalApproval,
} from "@/lib/workspace/validator";
import {
  computeClinicMetrics,
  computeSpecialtyBreakdown,
} from "@/lib/workspace/metrics";
import { queryWorkspaceAssistant } from "@/lib/workspace/ai-simulator";

describe("validateAppointmentMove", () => {
  it("flags FIXED_SESSION_LOCKED when trying to move a fixed session", () => {
    const res = validateAppointmentMove(
      CLINICA_HORIZONTE,
      "apt-1",
      { day: 2, hour: 10 },
      { role: "gestor", managerHasHighImpactDelegation: false }
    );
    expect(res.valid).toBe(false);
    expect(res.violations.some((v) => v.code === "FIXED_SESSION_LOCKED")).toBe(
      true
    );
  });

  it("flags OUTSIDE_CLINIC_HOURS for lunch break hour (12h)", () => {
    const res = validateAppointmentMove(
      CLINICA_HORIZONTE,
      "apt-2",
      { day: 0, hour: 12 },
      { role: "gestor", managerHasHighImpactDelegation: false }
    );
    expect(res.valid).toBe(false);
    expect(res.violations.some((v) => v.code === "OUTSIDE_CLINIC_HOURS")).toBe(
      true
    );
  });

  it("flags SPECIALTY_MISMATCH and CARE_LINK_BROKEN when changing linked therapist", () => {
    const res = validateAppointmentMove(
      CLINICA_HORIZONTE,
      "apt-5", // Ter 09h TO Paciente C linked to Prof 3
      { day: 1, hour: 9, professionalId: "prof-1" }, // Psicologia
      { role: "gerente", managerHasHighImpactDelegation: false }
    );
    expect(res.valid).toBe(false);
    expect(res.violations.some((v) => v.code === "SPECIALTY_MISMATCH")).toBe(true);
    expect(res.violations.some((v) => v.code === "CARE_LINK_BROKEN")).toBe(true);
    expect(res.impact).toBe("alto");
    expect(res.requiresManagerApproval).toBe(true);
  });

  it("flags PROFESSIONAL_OVERLAP when dropping onto an occupied therapist slot", () => {
    const res = validateAppointmentMove(
      CLINICA_HORIZONTE,
      "apt-7", // Qua 09h Fono Paciente B / Prof 2
      { day: 0, hour: 10 }, // Seg 10h already occupied by Prof 2
      { role: "gestor", managerHasHighImpactDelegation: false }
    );
    expect(res.valid).toBe(false);
    expect(
      res.violations.some(
        (v) =>
          v.code === "PROFESSIONAL_OVERLAP" || v.code === "PATIENT_OVERLAP"
      )
    ).toBe(true);
  });
});

describe("validateNewManualAppointment", () => {
  it("allows valid manual insertion into an open compatible window", () => {
    const res = validateNewManualAppointment(
      CLINICA_HORIZONTE,
      {
        patientId: "pac-f",
        professionalId: "prof-6",
        specialtyId: "psicologia",
        day: 2,
        hour: 14,
      },
      { role: "gestor", managerHasHighImpactDelegation: false }
    );
    expect(res.valid).toBe(true);
    expect(res.impact).toBe("baixo");
  });
});

describe("validateProposalApproval", () => {
  it("requires Gestor approval for high-impact proposals when Gerente lacks delegation", () => {
    const highProp = CLINICA_HORIZONTE.proposals.find((p) => p.id === "prop-2")!;
    const gerenteBlocked = validateProposalApproval(highProp, {
      role: "gerente",
      managerHasHighImpactDelegation: false,
    });
    expect(gerenteBlocked.canPublishDirectly).toBe(false);
    expect(gerenteBlocked.requiresManagerApproval).toBe(true);

    const gerenteDelegated = validateProposalApproval(highProp, {
      role: "gerente",
      managerHasHighImpactDelegation: true,
    });
    expect(gerenteDelegated.canPublishDirectly).toBe(true);
  });
});

describe("metrics", () => {
  it("returns safe zero-denominator occupancy on empty clinic", () => {
    const m = computeClinicMetrics(CLINICA_NOVA);
    expect(m.activeProfessionals).toBe(0);
    expect(m.plannedOccupancyRatio).toBeNull();
    expect(m.plannedOccupancyLabel).toBe("Sem base calculável");
  });

  it("computes positive capacity metrics on active clinic", () => {
    const m = computeClinicMetrics(CLINICA_HORIZONTE);
    expect(m.activeProfessionals).toBe(6);
    expect(m.activePatients).toBe(8);
    expect(m.activeConflictsCount).toBeGreaterThan(0);
    const breakdown = computeSpecialtyBreakdown(CLINICA_HORIZONTE);
    expect(breakdown).toHaveLength(5);
  });
});

describe("ai-simulator", () => {
  it("scopes responses strictly to active clinic and matches allowlisted intents", () => {
    const res = queryWorkspaceAssistant(
      CLINICA_HORIZONTE,
      "Quais pendências aguardam decisão?"
    );
    expect(res.intent).toBe("list_pending_issues");
    expect(res.bullets.length).toBeGreaterThan(0);

    const emptyRes = queryWorkspaceAssistant(
      CLINICA_NOVA,
      "Agenda do Paciente A"
    );
    expect(emptyRes.intent).toBe("list_patient_schedule");
    expect(emptyRes.title).toContain("Nenhum paciente");
  });
});
