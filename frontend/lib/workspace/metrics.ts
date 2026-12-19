import type { Clinic } from "./types";

/**
 * Pure KPI calculation module honoring Jornada §7.1:
 * - Explicitly separates contracted, available, scheduled, and vacant hours.
 * - Never prints "0%" when the denominator (available hours) is zero.
 */

export interface ClinicMetrics {
  activeProfessionals: number;
  activePatients: number;
  contractedHoursPerWeek: number;
  availableHoursPerWeek: number;
  scheduledHoursPerWeek: number;
  vacantHoursPerWeek: number;
  /** null when availableHoursPerWeek === 0 ("Sem base calculável") */
  plannedOccupancyRatio: number | null;
  plannedOccupancyLabel: string;
  requestedHoursPerWeek: number;
  unmetDemandHoursPerWeek: number;
  pendingProposalsCount: number;
  activeConflictsCount: number;
  openIssuesCount: number;
}

export interface SpecialtyCapacityRow {
  specialtyId: string;
  specialtyName: string;
  tint: string;
  professionalsCount: number;
  availableHours: number;
  scheduledHours: number;
  requestedHours: number;
  vacantHours: number;
  unmetDemandHours: number;
  occupancyRatio: number | null;
}

export function computeClinicMetrics(clinic: Clinic): ClinicMetrics {
  const activeProfs = clinic.professionals.filter((p) => p.active);
  const activePats = clinic.patients.filter((p) => p.active);

  const contractedHoursPerWeek = activeProfs.reduce(
    (sum, prof) => sum + prof.contractedHoursPerWeek,
    0
  );

  // Available hours capped by contracted hours per professional for fair weekly comparison
  const availableHoursPerWeek = activeProfs.reduce(
    (sum, prof) =>
      sum + Math.min(prof.availability.length, prof.contractedHoursPerWeek),
    0
  );

  const scheduledAppointments = clinic.appointments.filter(
    (a) => a.kind === "scheduled"
  );
  const scheduledHoursPerWeek = scheduledAppointments.reduce(
    (sum, a) => sum + a.durationHours,
    0
  );

  const vacantHoursPerWeek = Math.max(
    0,
    availableHoursPerWeek - scheduledHoursPerWeek
  );

  const plannedOccupancyRatio =
    availableHoursPerWeek > 0
      ? Math.min(1, scheduledHoursPerWeek / availableHoursPerWeek)
      : null;

  const plannedOccupancyLabel =
    plannedOccupancyRatio !== null
      ? `${Math.round(plannedOccupancyRatio * 100)}%`
      : "Sem base calculável";

  const requestedHoursPerWeek = activePats.reduce(
    (sum, pat) =>
      sum + pat.requirements.reduce((acc, req) => acc + req.hoursPerWeek, 0),
    0
  );

  const unmetDemandHoursPerWeek = Math.max(
    0,
    requestedHoursPerWeek - scheduledHoursPerWeek
  );

  const pendingProposalsCount = clinic.proposals.filter(
    (p) => p.status === "pending" || p.status === "awaiting_manager"
  ).length;

  const activeConflictsCount = scheduledAppointments.filter(
    (a) => a.status === "conflict"
  ).length;

  const openIssuesCount = clinic.pendingIssues.filter((i) => !i.resolved).length;

  return {
    activeProfessionals: activeProfs.length,
    activePatients: activePats.length,
    contractedHoursPerWeek,
    availableHoursPerWeek,
    scheduledHoursPerWeek,
    vacantHoursPerWeek,
    plannedOccupancyRatio,
    plannedOccupancyLabel,
    requestedHoursPerWeek,
    unmetDemandHoursPerWeek,
    pendingProposalsCount,
    activeConflictsCount,
    openIssuesCount,
  };
}

export function computeSpecialtyBreakdown(
  clinic: Clinic
): SpecialtyCapacityRow[] {
  const activeProfs = clinic.professionals.filter((p) => p.active);
  const activePats = clinic.patients.filter((p) => p.active);
  const scheduled = clinic.appointments.filter((a) => a.kind === "scheduled");

  return clinic.specialties.map((spec) => {
    const specProfs = activeProfs.filter((p) =>
      p.specialtyIds.includes(spec.id)
    );
    const availableHours = specProfs.reduce(
      (sum, prof) =>
        sum + Math.min(prof.availability.length, prof.contractedHoursPerWeek),
      0
    );
    const scheduledHours = scheduled
      .filter((a) => a.specialtyId === spec.id)
      .reduce((sum, a) => sum + a.durationHours, 0);
    const requestedHours = activePats.reduce((sum, pat) => {
      const req = pat.requirements.find((r) => r.specialtyId === spec.id);
      return sum + (req ? req.hoursPerWeek : 0);
    }, 0);
    const vacantHours = Math.max(0, availableHours - scheduledHours);
    const unmetDemandHours = Math.max(0, requestedHours - scheduledHours);

    return {
      specialtyId: spec.id,
      specialtyName: spec.name,
      tint: spec.tint,
      professionalsCount: specProfs.length,
      availableHours,
      scheduledHours,
      requestedHours,
      vacantHours,
      unmetDemandHours,
      occupancyRatio:
        availableHours > 0 ? Math.min(1, scheduledHours / availableHours) : null,
    };
  });
}
