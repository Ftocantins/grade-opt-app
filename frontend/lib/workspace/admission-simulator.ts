import type {
  AdmissionAlternative,
  AdmissionDomainStatus,
  AvailabilitySlot,
  Clinic,
  DayOfWeek,
  SolverStatus,
  SpecialtyShortfall,
  TherapyRequirement,
} from "./types";
import { DAY_LABELS, formatHourSlot, getClinicHours } from "./types";

/**
 * Pure synthetic simulators for:
 * 1) IA — texto intake extraction (Jornada §9.4, D12)
 * 2) CP-SAT admission optimization & capacity alternatives (Jornada §10, D14)
 *
 * Never contacts external LLMs or claims real solver execution.
 */

export interface PatientIntakeDraft {
  name: string;
  preferredName: string;
  guardianName: string;
  contactInfo: string;
  requirements: TherapyRequirement[];
  availability: AvailabilitySlot[];
  linkedProfessionals: Record<string, string>; // specialtyId -> professionalId
}

export interface IntakeExtractionFlag {
  field: string;
  message: string;
}

export interface IntakeExtractionResult {
  draft: PatientIntakeDraft;
  flags: IntakeExtractionFlag[];
  extractedJson: string;
}

export interface ProposedSlotAllocation {
  specialtyId: string;
  professionalId: string;
  day: DayOfWeek;
  hour: number;
}

export interface AdmissionSimulationResult {
  solverStatus: SolverStatus;
  domainStatus: AdmissionDomainStatus;
  summary: string;
  proposedSlots: ProposedSlotAllocation[];
  shortfalls: SpecialtyShortfall[];
  alternatives: AdmissionAlternative[];
}

export const SAMPLE_INTAKE_VIABLE =
  "Olá! Gostaria de cadastrar Paciente I (preferido: I), responsável Responsável Exemplo (contato@familia.exemplo). Precisa de 1h de Psicologia e 1h de Terapia Ocupacional por semana. Disponível de segunda a sexta no turno da tarde (13h às 16h).";

export const SAMPLE_INTAKE_SHORTFALL =
  "Novo paciente: Paciente J, responsável Família Exemplo. Demanda semanal: 6h de Fonoaudiologia e 1h de Psicologia. Disponível apenas às terças e quintas pela manhã (09h às 11h).";

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function buildAvailabilityFromText(
  normalizedText: string,
  clinic: Clinic
): { slots: AvailabilitySlot[]; inferred: boolean } {
  const clinicHours = getClinicHours(clinic);
  let days: DayOfWeek[] = [];

  if (normalizedText.includes("segunda a sexta") || normalizedText.includes("seg a sex")) {
    days = clinic.operatingDays.filter((d) => d <= 4);
  } else {
    if (normalizedText.includes("segunda") || normalizedText.includes("seg ")) days.push(0);
    if (normalizedText.includes("terca") || normalizedText.includes("ter ")) days.push(1);
    if (normalizedText.includes("quarta") || normalizedText.includes("qua ")) days.push(2);
    if (normalizedText.includes("quinta") || normalizedText.includes("qui ")) days.push(3);
    if (normalizedText.includes("sexta") || normalizedText.includes("sex ")) days.push(4);
  }

  let inferred = false;
  if (days.length === 0) {
    days = [...clinic.operatingDays];
    inferred = true;
  }

  let hours: number[] = [];
  const wantsMorning =
    normalizedText.includes("manha") ||
    normalizedText.includes("08h") ||
    normalizedText.includes("09h");
  const wantsAfternoon =
    normalizedText.includes("tarde") ||
    normalizedText.includes("13h") ||
    normalizedText.includes("14h");

  if (wantsMorning && !wantsAfternoon) {
    hours = clinicHours.filter((h) => h < 12);
  } else if (wantsAfternoon && !wantsMorning) {
    hours = clinicHours.filter((h) => h >= 13);
  } else {
    hours = [...clinicHours];
    if (!wantsMorning && !wantsAfternoon) inferred = true;
  }

  // Respect explicit narrow range like "09h as 11h"
  const rangeMatch = normalizedText.match(/(\d{1,2})h\s*(?:as|a|-)\s*(\d{1,2})h/);
  if (rangeMatch) {
    const start = Number(rangeMatch[1]);
    const end = Number(rangeMatch[2]);
    if (Number.isFinite(start) && Number.isFinite(end) && end > start) {
      hours = hours.filter((h) => h >= start && h < end);
    }
  }

  const slots: AvailabilitySlot[] = [];
  for (const day of days) {
    for (const hour of hours) {
      slots.push({ day, hour });
    }
  }
  return { slots, inferred };
}

export function parsePatientIntakeText(
  rawText: string,
  clinic: Clinic
): IntakeExtractionResult {
  const trimmed = rawText.trim();
  const norm = normalize(trimmed);
  const flags: IntakeExtractionFlag[] = [];

  // Extract patient name
  const nameMatch = trimmed.match(
    /(?:paciente[:\s]+|cadastrar\s+)([A-ZÀ-Ú][\wÀ-ú]*(?:\s+[A-ZÀ-Ú][\wÀ-ú]*)?)/i
  );
  const name = nameMatch?.[1]?.trim()
    ? nameMatch[0].toLowerCase().includes("paciente")
      ? `Paciente ${nameMatch[1].replace(/^paciente\s+/i, "").trim()}`
      : nameMatch[1].trim()
    : "";

  if (!name) {
    flags.push({
      field: "Nome do paciente",
      message: "Não foi possível identificar o nome com segurança; preencha antes de avançar.",
    });
  }

  // Extract optional guardian & email
  const guardianMatch = trimmed.match(
    /respons[aá]vel[:\s]+([^.,;\n()]+)/i
  );
  const emailMatch = trimmed.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);

  // Extract therapy requirements per clinic specialty
  const requirements: TherapyRequirement[] = [];
  for (const spec of clinic.specialties) {
    const specNorm = normalize(spec.name);
    const shortNorm = normalize(spec.shortName);
    const pattern = new RegExp(
      `(\\d+)\\s*(?:h|hora|horas|sessao|sessoes)?\\s*(?:de\\s+)?(?:${specNorm}|${shortNorm})`,
      "i"
    );
    const match = norm.match(pattern);
    if (match) {
      const hours = Math.max(1, Math.min(10, Number(match[1])));
      requirements.push({ specialtyId: spec.id, hoursPerWeek: hours });
    } else if (norm.includes(specNorm)) {
      requirements.push({ specialtyId: spec.id, hoursPerWeek: 1 });
      flags.push({
        field: `Carga de ${spec.name}`,
        message: `Especialidade citada sem carga semanal explícita; assumida 1 h/sem para revisão.`,
      });
    }
  }

  if (requirements.length === 0) {
    flags.push({
      field: "Terapias solicitadas",
      message: "Nenhuma especialidade da clínica foi detectada no texto; selecione manualmente.",
    });
  }

  const { slots, inferred } = buildAvailabilityFromText(norm, clinic);
  if (inferred || slots.length === 0) {
    flags.push({
      field: "Disponibilidade semanal",
      message:
        "Janelas de dia/turno incompletas no texto; revise a grade de disponibilidade antes de continuar.",
    });
  }

  const draft: PatientIntakeDraft = {
    name,
    preferredName: "",
    guardianName: guardianMatch?.[1]?.trim() ?? "",
    contactInfo: emailMatch?.[0] ?? "",
    requirements,
    availability: slots,
    linkedProfessionals: {},
  };

  return {
    draft,
    flags,
    extractedJson: JSON.stringify(
      {
        paciente: draft.name || null,
        responsavel: draft.guardianName || null,
        contato: draft.contactInfo || null,
        terapias: draft.requirements,
        totalJanelasDisponiveis: draft.availability.length,
        flagsRevisao: flags.length,
      },
      null,
      2
    ),
  };
}

/**
 * Deterministic synthetic CP-SAT admission simulator (Jornada §10.1–10.3).
 * Greedily allocates compatible non-overlapping slots respecting clinic hours,
 * patient/professional availability, qualifications, and care links, then
 * diagnoses specialty shortfalls and builds conditioned alternatives.
 */
export function simulateAdmissionOptimization(
  clinic: Clinic,
  draft: PatientIntakeDraft
): AdmissionSimulationResult {
  const clinicHours = new Set(getClinicHours(clinic));
  const validPatientSlots = draft.availability.filter(
    (s) => clinic.operatingDays.includes(s.day) && clinicHours.has(s.hour)
  );

  // Track occupied (profId, day, hour) and patient (day, hour)
  const busyProfSlots = new Set<string>();
  for (const apt of clinic.appointments) {
    if (apt.kind === "scheduled") {
      busyProfSlots.add(`${apt.professionalId}:${apt.day}:${apt.hour}`);
    }
  }
  const usedPatientSlots = new Set<string>();
  const proposedSlots: ProposedSlotAllocation[] = [];
  const shortfalls: SpecialtyShortfall[] = [];

  for (const req of draft.requirements) {
    const linkedProfId = draft.linkedProfessionals[req.specialtyId];
    const eligibleProfs = clinic.professionals.filter(
      (p) =>
        p.active &&
        p.specialtyIds.includes(req.specialtyId) &&
        (!linkedProfId || p.id === linkedProfId)
    );

    let allocated = 0;

    for (const slot of validPatientSlots) {
      if (allocated >= req.hoursPerWeek) break;
      const pKey = `${slot.day}:${slot.hour}`;
      if (usedPatientSlots.has(pKey)) continue;

      const candidateProf = eligibleProfs.find((prof) => {
        const isAvailable = prof.availability.some(
          (a) => a.day === slot.day && a.hour === slot.hour
        );
        const isFree = !busyProfSlots.has(`${prof.id}:${slot.day}:${slot.hour}`);
        return isAvailable && isFree;
      });

      if (candidateProf) {
        usedPatientSlots.add(pKey);
        busyProfSlots.add(`${candidateProf.id}:${slot.day}:${slot.hour}`);
        proposedSlots.push({
          specialtyId: req.specialtyId,
          professionalId: candidateProf.id,
          day: slot.day,
          hour: slot.hour,
        });
        allocated += 1;
      }
    }

    if (allocated < req.hoursPerWeek) {
      shortfalls.push({
        specialtyId: req.specialtyId,
        requestedHours: req.hoursPerWeek,
        allocatedHours: allocated,
        missingHours: req.hoursPerWeek - allocated,
      });
    }
  }

  const totalRequested = draft.requirements.reduce(
    (sum, r) => sum + r.hoursPerWeek,
    0
  );

  if (shortfalls.length === 0 && proposedSlots.length > 0) {
    const slotsLabel = proposedSlots
      .map((s) => `${DAY_LABELS[s.day]} ${formatHourSlot(s.hour)}`)
      .join(", ");
    return {
      solverStatus: "OPTIMAL",
      domainStatus: "full_admission",
      summary: `Inserção integral viável sem fricção (${proposedSlots.length} h/sem): ${slotsLabel}.`,
      proposedSlots,
      shortfalls: [],
      alternatives: [],
    };
  }

  if (validPatientSlots.length < totalRequested) {
    return {
      solverStatus: "INFEASIBLE",
      domainStatus: "insufficient_patient_time",
      summary:
        "As janelas informadas para o paciente são menores que a carga semanal solicitada.",
      proposedSlots,
      shortfalls,
      alternatives: [
        {
          id: "alt-partial",
          kind: "partial_offer",
          title:
            proposedSlots.length > 0
              ? `Oferta parcial (${proposedSlots.length} de ${totalRequested} h/sem)`
              : "Revisar disponibilidade do paciente",
          description:
            proposedSlots.length > 0
              ? "Publicar os horários compatíveis agora e manter o déficit em pendência."
              : "Amplie as janelas do paciente na etapa anterior para viabilizar encaixes.",
          impact: "medio",
          requiresApproval: false,
        },
        {
          id: "alt-pending",
          kind: "record_pending",
          title: "Salvar paciente e registrar pendência",
          description:
            "Mantém a agenda vigente inalterada e adiciona o déficit à fila de pendências.",
          impact: "baixo",
          requiresApproval: false,
        },
      ],
    };
  }

  const shortfallNames = shortfalls
    .map((sf) => {
      const spec = clinic.specialties.find((s) => s.id === sf.specialtyId);
      return `${spec?.name ?? sf.specialtyId} (-${sf.missingHours} h/sem)`;
    })
    .join(", ");

  const alternatives: AdmissionAlternative[] = [
    {
      id: "alt-expand",
      kind: "expand_load",
      title: `Ampliar carga de especialista (${shortfallNames})`,
      description:
        "Registrar necessidade de horas adicionais na especialidade faltante. Exige aprovação do Gestor antes de alterar a grade.",
      impact: "alto",
      requiresApproval: true,
    },
    {
      id: "alt-delay",
      kind: "delay_start",
      title: "Avaliar início posterior (em 1 a 2 semanas)",
      description:
        "Mantém o paciente em fila de espera com previsão sujeita a confirmação de altas ou liberações futuras.",
      impact: "baixo",
      requiresApproval: false,
    },
    {
      id: "alt-hire",
      kind: "hire_professional",
      title: "Planejar contratação na especialidade faltante",
      description:
        "Quantifica o déficit semanal no painel de pendências (nenhuma ação externa é executada automaticamente).",
      impact: "alto",
      requiresApproval: true,
    },
  ];

  if (proposedSlots.length > 0) {
    alternatives.unshift({
      id: "alt-partial",
      kind: "partial_offer",
      title: `Contraproposta parcial (${proposedSlots.length} de ${totalRequested} h/sem)`,
      description: `Criar proposta para os ${proposedSlots.length} horário(s) compatíveis e registrar déficit de ${shortfallNames} como pendência.`,
      impact: "medio",
      requiresApproval: false,
    });
  }

  alternatives.push({
    id: "alt-pending",
    kind: "record_pending",
    title: "Registrar pendência sem alterar a agenda",
    description:
      "Cadastra a ficha validada do paciente e preserva integralmente a grade vigente.",
    impact: "baixo",
    requiresApproval: false,
  });

  return {
    solverStatus: proposedSlots.length > 0 ? "FEASIBLE" : "INFEASIBLE",
    domainStatus: proposedSlots.length > 0 ? "counter_offer" : "manager_action",
    summary: `Capacidade insuficiente em ${shortfallNames}. Compare as alternativas abaixo antes de decidir.`,
    proposedSlots,
    shortfalls,
    alternatives,
  };
}
