import { describe, expect, it } from "vitest";
import { CLINICA_HORIZONTE } from "@/lib/workspace/synthetic-fixtures";
import {
  SAMPLE_INTAKE_SHORTFALL,
  SAMPLE_INTAKE_VIABLE,
  parsePatientIntakeText,
  simulateAdmissionOptimization,
} from "@/lib/workspace/admission-simulator";
import {
  MAX_IMPORT_BATCH_FILES,
  canConsolidateImportBatch,
  createDemoImportBatch,
  validateImportFiles,
} from "@/lib/workspace/import-simulator";
import { validateNewManualAppointment } from "@/lib/workspace/validator";

describe("admission-simulator", () => {
  it("parses viable intake text and returns OPTIMAL full_admission", () => {
    const parsed = parsePatientIntakeText(
      SAMPLE_INTAKE_VIABLE,
      CLINICA_HORIZONTE
    );
    expect(parsed.draft.name).toContain("Paciente I");
    expect(parsed.draft.requirements.length).toBeGreaterThanOrEqual(2);
    expect(parsed.draft.availability.length).toBeGreaterThan(0);

    const sim = simulateAdmissionOptimization(CLINICA_HORIZONTE, parsed.draft);
    expect(sim.solverStatus).toBe("OPTIMAL");
    expect(sim.domainStatus).toBe("full_admission");
    expect(sim.shortfalls).toHaveLength(0);
    expect(sim.proposedSlots.length).toBe(2);
  });

  it("diagnoses shortfall and returns conditioned alternatives for high Fono demand", () => {
    const parsed = parsePatientIntakeText(
      SAMPLE_INTAKE_SHORTFALL,
      CLINICA_HORIZONTE
    );
    const sim = simulateAdmissionOptimization(CLINICA_HORIZONTE, parsed.draft);
    expect(sim.domainStatus).not.toBe("full_admission");
    expect(sim.shortfalls.length).toBeGreaterThan(0);
    expect(sim.alternatives.length).toBeGreaterThan(0);
  });
});

describe("import-simulator", () => {
  it("rejects batches exceeding MAX_IMPORT_BATCH_FILES or unsupported extensions", () => {
    const tooMany = validateImportFiles(
      Array.from({ length: MAX_IMPORT_BATCH_FILES + 1 }, (_, i) => `f${i}.csv`)
    );
    expect(tooMany.valid).toBe(false);

    const badExt = validateImportFiles(["dados.exe"]);
    expect(badExt.valid).toBe(false);
  });

  it("blocks consolidation until every bloqueante flag is resolved", () => {
    const batch = createDemoImportBatch();
    expect(canConsolidateImportBatch(batch)).toBe(false);

    const resolvedBatch = {
      ...batch,
      flags: batch.flags.map((f) =>
        f.severity === "bloqueante" ? { ...f, resolved: true, resolvedValue: "OK" } : f
      ),
    };
    expect(canConsolidateImportBatch(resolvedBatch)).toBe(true);
  });
});

describe("trash revalidation", () => {
  it("blocks restoring an appointment onto an already occupied therapist slot", () => {
    const check = validateNewManualAppointment(
      CLINICA_HORIZONTE,
      {
        patientId: "pac-f",
        professionalId: "prof-1",
        specialtyId: "psicologia",
        day: 0,
        hour: 9, // Seg 09h occupied by Prof 1 + Paciente A
      },
      { role: "gestor", managerHasHighImpactDelegation: false }
    );
    expect(check.valid).toBe(false);
    expect(check.violations.some((v) => v.code === "PROFESSIONAL_OVERLAP")).toBe(
      true
    );
  });
});
