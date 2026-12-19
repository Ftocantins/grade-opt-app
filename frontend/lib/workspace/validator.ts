import type {
  Appointment,
  Clinic,
  DayOfWeek,
  ImpactLevel,
  MoveValidationResult,
  OptimizationProposal,
  ValidationViolation,
  WorkspaceRole,
} from "./types";
import { DAY_FULL_LABELS, formatHourSlot, getClinicHours } from "./types";

/**
 * Pure independent constraint validator simulating backend authority checks
 * (Jornada §6.2 & §10.3). Never mutates input clinic state.
 */

function isWithinClinicHours(
  clinic: Clinic,
  day: DayOfWeek,
  hour: number
): boolean {
  if (!clinic.operatingDays.includes(day)) return false;
  return getClinicHours(clinic).includes(hour);
}

function hasAvailability(
  slots: Array<{ day: DayOfWeek; hour: number }>,
  day: DayOfWeek,
  hour: number
): boolean {
  return slots.some((slot) => slot.day === day && slot.hour === hour);
}

export function validateAppointmentMove(
  clinic: Clinic,
  appointmentId: string,
  target: {
    day: DayOfWeek;
    hour: number;
    professionalId?: string;
  },
  context: {
    role: WorkspaceRole;
    managerHasHighImpactDelegation: boolean;
  }
): MoveValidationResult {
  const appointment = clinic.appointments.find((a) => a.id === appointmentId);
  if (!appointment) {
    return {
      valid: false,
      violations: [
        {
          code: "FIXED_SESSION_LOCKED",
          message: "Atendimento não encontrado na versão atual da agenda.",
        },
      ],
      impact: "medio",
      impactReason: "Registro indisponível para validação.",
      requiresManagerApproval: true,
    };
  }

  const targetProfessionalId =
    target.professionalId ?? appointment.professionalId;
  const patient = clinic.patients.find((p) => p.id === appointment.patientId);
  const professional = clinic.professionals.find(
    (p) => p.id === targetProfessionalId
  );
  const specialty = clinic.specialties.find(
    (s) => s.id === appointment.specialtyId
  );
  const violations: ValidationViolation[] = [];

  if (appointment.fixed) {
    violations.push({
      code: "FIXED_SESSION_LOCKED",
      message:
        "Esta sessão está marcada como fixa na grade vigente e exige revisão manual de exceção.",
    });
  }

  if (!isWithinClinicHours(clinic, target.day, target.hour)) {
    violations.push({
      code: "OUTSIDE_CLINIC_HOURS",
      message: `${DAY_FULL_LABELS[target.day]}, ${formatHourSlot(target.hour)} está fora do horário de funcionamento da clínica.`,
    });
  }

  if (
    professional &&
    !professional.specialtyIds.includes(appointment.specialtyId)
  ) {
    violations.push({
      code: "SPECIALTY_MISMATCH",
      message: `${professional.name} não possui habilitação registrada para ${specialty?.name ?? "esta especialidade"}.`,
    });
  }

  if (
    patient &&
    !hasAvailability(patient.availability, target.day, target.hour)
  ) {
    violations.push({
      code: "OUTSIDE_PATIENT_AVAILABILITY",
      message: `${patient.name} não informou disponibilidade em ${DAY_FULL_LABELS[target.day]}, ${formatHourSlot(target.hour)}.`,
    });
  }

  if (
    professional &&
    !hasAvailability(professional.availability, target.day, target.hour)
  ) {
    violations.push({
      code: "OUTSIDE_PROFESSIONAL_AVAILABILITY",
      message: `${professional.name} não está disponível em ${DAY_FULL_LABELS[target.day]}, ${formatHourSlot(target.hour)}.`,
    });
  }

  const mandatoryLink = clinic.careLinks.find(
    (link) =>
      link.mandatory &&
      link.patientId === appointment.patientId &&
      link.specialtyId === appointment.specialtyId
  );
  const breaksCareLink =
    Boolean(mandatoryLink) &&
    mandatoryLink!.professionalId !== targetProfessionalId;

  if (breaksCareLink) {
    const linkedProf = clinic.professionals.find(
      (p) => p.id === mandatoryLink!.professionalId
    );
    violations.push({
      code: "CARE_LINK_BROKEN",
      message: `Vínculo terapêutico obrigatório exige manter ${linkedProf?.name ?? "o terapeuta vinculado"} para ${patient?.name ?? "o paciente"}.`,
    });
  }

  // Only compare against other scheduled (non-proposal) sessions
  const others = clinic.appointments.filter(
    (a) => a.id !== appointment.id && a.kind === "scheduled"
  );

  const patientConflict = others.find(
    (a) =>
      a.patientId === appointment.patientId &&
      a.day === target.day &&
      a.hour === target.hour
  );
  if (patientConflict) {
    violations.push({
      code: "PATIENT_OVERLAP",
      message: `${patient?.name ?? "Paciente"} já possui sessão agendada em ${DAY_FULL_LABELS[target.day]}, ${formatHourSlot(target.hour)}.`,
    });
  }

  const professionalConflict = others.find(
    (a) =>
      a.professionalId === targetProfessionalId &&
      a.day === target.day &&
      a.hour === target.hour
  );
  if (professionalConflict) {
    const otherPatient = clinic.patients.find(
      (p) => p.id === professionalConflict.patientId
    );
    violations.push({
      code: "PROFESSIONAL_OVERLAP",
      message: `${professional?.name ?? "Profissional"} já atende ${otherPatient?.name ?? "outro paciente"} em ${DAY_FULL_LABELS[target.day]}, ${formatHourSlot(target.hour)}.`,
    });
  }

  let impact: ImpactLevel = "baixo";
  let impactReason = "Ajuste pontual sem conflitos nem quebra de vínculo.";

  if (breaksCareLink) {
    impact = "alto";
    impactReason =
      "Alteração de terapeuta com vínculo obrigatório (alto impacto).";
  } else if (targetProfessionalId !== appointment.professionalId) {
    impact = "alto";
    impactReason = "Troca de profissional em sessão já publicada (alto impacto).";
  } else if (
    target.day !== appointment.day ||
    target.hour !== appointment.hour
  ) {
    impact = "medio";
    impactReason =
      "Remanejamento de horário preservando terapeuta e vínculos (médio impacto).";
  }

  const requiresManagerApproval =
    impact === "alto" &&
    context.role !== "gestor" &&
    !context.managerHasHighImpactDelegation;

  return {
    valid: violations.length === 0,
    violations,
    impact,
    impactReason,
    requiresManagerApproval,
  };
}

export function validateNewManualAppointment(
  clinic: Clinic,
  candidate: {
    patientId: string;
    professionalId: string;
    specialtyId: string;
    day: DayOfWeek;
    hour: number;
  },
  context: {
    role: WorkspaceRole;
    managerHasHighImpactDelegation: boolean;
  }
): MoveValidationResult {
  const patient = clinic.patients.find((p) => p.id === candidate.patientId);
  const professional = clinic.professionals.find(
    (p) => p.id === candidate.professionalId
  );
  const specialty = clinic.specialties.find(
    (s) => s.id === candidate.specialtyId
  );
  const violations: ValidationViolation[] = [];

  if (!isWithinClinicHours(clinic, candidate.day, candidate.hour)) {
    violations.push({
      code: "OUTSIDE_CLINIC_HOURS",
      message: `${DAY_FULL_LABELS[candidate.day]}, ${formatHourSlot(candidate.hour)} está fora do funcionamento da clínica.`,
    });
  }

  if (
    professional &&
    !professional.specialtyIds.includes(candidate.specialtyId)
  ) {
    violations.push({
      code: "SPECIALTY_MISMATCH",
      message: `${professional.name} não está habilitado(a) para ${specialty?.name ?? "esta especialidade"}.`,
    });
  }

  if (
    patient &&
    !hasAvailability(patient.availability, candidate.day, candidate.hour)
  ) {
    violations.push({
      code: "OUTSIDE_PATIENT_AVAILABILITY",
      message: `${patient.name} não possui disponibilidade declarada neste horário.`,
    });
  }

  if (
    professional &&
    !hasAvailability(professional.availability, candidate.day, candidate.hour)
  ) {
    violations.push({
      code: "OUTSIDE_PROFESSIONAL_AVAILABILITY",
      message: `${professional.name} não possui disponibilidade declarada neste horário.`,
    });
  }

  const mandatoryLink = clinic.careLinks.find(
    (link) =>
      link.mandatory &&
      link.patientId === candidate.patientId &&
      link.specialtyId === candidate.specialtyId
  );
  if (
    mandatoryLink &&
    mandatoryLink.professionalId !== candidate.professionalId
  ) {
    const linkedProf = clinic.professionals.find(
      (p) => p.id === mandatoryLink.professionalId
    );
    violations.push({
      code: "CARE_LINK_BROKEN",
      message: `Vínculo terapêutico obrigatório aponta para ${linkedProf?.name ?? "outro profissional"}.`,
    });
  }

  const scheduled = clinic.appointments.filter((a) => a.kind === "scheduled");

  if (
    scheduled.some(
      (a) =>
        a.patientId === candidate.patientId &&
        a.day === candidate.day &&
        a.hour === candidate.hour
    )
  ) {
    violations.push({
      code: "PATIENT_OVERLAP",
      message: `${patient?.name ?? "Paciente"} já tem sessão neste dia e horário.`,
    });
  }

  const profBusy = scheduled.find(
    (a) =>
      a.professionalId === candidate.professionalId &&
      a.day === candidate.day &&
      a.hour === candidate.hour
  );
  if (profBusy) {
    const other = clinic.patients.find((p) => p.id === profBusy.patientId);
    violations.push({
      code: "PROFESSIONAL_OVERLAP",
      message: `${professional?.name ?? "Profissional"} já atende ${other?.name ?? "outro paciente"} neste horário.`,
    });
  }

  const impact: ImpactLevel = "baixo";
  const requiresManagerApproval = false;

  return {
    valid: violations.length === 0,
    violations,
    impact,
    impactReason:
      "Inserção manual direta em janela livre (sem acionar o motor de otimização).",
    requiresManagerApproval:
      requiresManagerApproval &&
      context.role !== "gestor" &&
      !context.managerHasHighImpactDelegation,
  };
}

export function validateProposalApproval(
  proposal: OptimizationProposal,
  context: {
    role: WorkspaceRole;
    managerHasHighImpactDelegation: boolean;
  }
): {
  canPublishDirectly: boolean;
  requiresManagerApproval: boolean;
  message: string;
} {
  if (
    proposal.impact === "alto" &&
    context.role !== "gestor" &&
    !context.managerHasHighImpactDelegation
  ) {
    return {
      canPublishDirectly: false,
      requiresManagerApproval: true,
      message:
        "Proposta de alto impacto requer aprovação prévia do Gestor (ou delegação específica ativa).",
    };
  }

  return {
    canPublishDirectly: true,
    requiresManagerApproval: false,
    message:
      proposal.impact === "baixo"
        ? "Inserção integral de baixo impacto pronta para confirmação e publicação."
        : "Autorização disponível para confirmar e publicar esta proposta na grade vigente.",
  };
}

/**
 * Helper to recompute conflict flags across scheduled sessions in a clinic.
 */
export function recomputeConflicts(
  appointments: Appointment[],
  patients: Clinic["patients"],
  professionals: Clinic["professionals"]
): Appointment[] {
  const scheduled = appointments.filter((a) => a.kind === "scheduled");

  return appointments.map((apt) => {
    if (apt.kind === "proposal") return apt;

    const overlappingProf = scheduled.find(
      (other) =>
        other.id !== apt.id &&
        other.professionalId === apt.professionalId &&
        other.day === apt.day &&
        other.hour === apt.hour
    );
    const overlappingPatient = scheduled.find(
      (other) =>
        other.id !== apt.id &&
        other.patientId === apt.patientId &&
        other.day === apt.day &&
        other.hour === apt.hour
    );

    if (overlappingProf) {
      const prof = professionals.find((p) => p.id === apt.professionalId);
      const otherPac = patients.find(
        (p) => p.id === overlappingProf.patientId
      );
      return {
        ...apt,
        status: "conflict",
        conflictNote: `Sobreposição para ${prof?.name ?? "profissional"} com ${otherPac?.name ?? "outro paciente"} em ${DAY_FULL_LABELS[apt.day]}, ${formatHourSlot(apt.hour)}.`,
      };
    }

    if (overlappingPatient) {
      const pac = patients.find((p) => p.id === apt.patientId);
      return {
        ...apt,
        status: "conflict",
        conflictNote: `${pac?.name ?? "Paciente"} possui duas sessões sobrepostas em ${DAY_FULL_LABELS[apt.day]}, ${formatHourSlot(apt.hour)}.`,
      };
    }

    return {
      ...apt,
      status: "active",
      conflictNote: undefined,
    };
  });
}
