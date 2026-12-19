/**
 * Strict domain contracts for the GradeLeve post-login workspace prototype.
 * Mirrors the conceptual model in GradeLeve_Consolidacao_Jornada_Usuario.md §5–§14.
 * Designed so FastAPI/Supabase adapters can replace the synthetic store later.
 */

export type WorkspaceRole = "gestor" | "gerente";

/** 0 = Segunda, 1 = Terça, 2 = Quarta, 3 = Quinta, 4 = Sexta, 5 = Sábado, 6 = Domingo */
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const DAY_LABELS: Record<DayOfWeek, string> = {
  0: "Seg",
  1: "Ter",
  2: "Qua",
  3: "Qui",
  4: "Sex",
  5: "Sáb",
  6: "Dom",
};

export const DAY_FULL_LABELS: Record<DayOfWeek, string> = {
  0: "Segunda-feira",
  1: "Terça-feira",
  2: "Quarta-feira",
  3: "Quinta-feira",
  4: "Sexta-feira",
  5: "Sábado",
  6: "Domingo",
};

export type SpecialtyTint =
  | "honeydew"
  | "soft-blue"
  | "lavender"
  | "apricot"
  | "sage";

export type ScheduleViewMode =
  | "clinica"
  | "profissional"
  | "paciente"
  | "especialidade";

export type ClinicSizeBand =
  | "ate_10"
  | "ate_20"
  | "ate_30"
  | "ate_50"
  | "ate_100";

export const CLINIC_SIZE_LABELS: Record<ClinicSizeBand, string> = {
  ate_10: "Até 10 pacientes",
  ate_20: "Até 20 pacientes",
  ate_30: "Até 30 pacientes",
  ate_50: "Até 50 pacientes",
  ate_100: "Até 100 pacientes",
};

export interface OperatingShift {
  id: string;
  label: string;
  startHour: number; // inclusive, e.g. 8
  endHour: number; // exclusive, e.g. 12 => slots 8, 9, 10, 11
}

export interface AvailabilitySlot {
  day: DayOfWeek;
  hour: number; // discrete 60-min slot start hour, e.g. 9 => 09h–10h
}

export interface Specialty {
  id: string;
  name: string;
  shortName: string;
  tint: SpecialtyTint;
}

export interface Professional {
  id: string;
  name: string;
  roleTitle: string;
  specialtyIds: string[];
  contractedHoursPerWeek: number;
  availability: AvailabilitySlot[];
  active: boolean;
}

export interface TherapyRequirement {
  specialtyId: string;
  hoursPerWeek: number;
}

export interface CareLink {
  id: string;
  patientId: string;
  specialtyId: string;
  professionalId: string;
  mandatory: boolean;
}

export interface Patient {
  id: string;
  name: string;
  preferredName?: string;
  guardianName?: string;
  contactInfo?: string;
  active: boolean;
  requirements: TherapyRequirement[];
  availability: AvailabilitySlot[];
}

export type AppointmentKind = "scheduled" | "proposal";
export type AppointmentStatus = "active" | "conflict";

export interface Appointment {
  id: string;
  clinicId: string;
  patientId: string;
  professionalId: string;
  specialtyId: string;
  day: DayOfWeek;
  hour: number;
  durationHours: 1;
  kind: AppointmentKind;
  status: AppointmentStatus;
  fixed?: boolean;
  proposalId?: string;
  conflictNote?: string;
}

export type ImpactLevel = "baixo" | "medio" | "alto";

export type SolverStatus = "OPTIMAL" | "FEASIBLE" | "INFEASIBLE" | "UNKNOWN";
export type JobStatus = "queued" | "running" | "completed" | "failed" | "cancelled";
export type AdmissionDomainStatus =
  | "full_admission"
  | "counter_offer"
  | "manager_action"
  | "insufficient_patient_time";

export interface SpecialtyShortfall {
  specialtyId: string;
  requestedHours: number;
  allocatedHours: number;
  missingHours: number;
}

export interface AdmissionAlternative {
  id: string;
  kind:
    | "expand_load"
    | "hire_professional"
    | "reschedule_preview"
    | "delay_start"
    | "partial_offer"
    | "record_pending";
  title: string;
  description: string;
  impact: ImpactLevel;
  requiresApproval: boolean;
}

export interface OptimizationRun {
  id: string;
  patientId: string;
  patientName: string;
  createdAt: string;
  jobStatus: JobStatus;
  solverStatus: SolverStatus;
  domainStatus: AdmissionDomainStatus;
  scheduleState: "proposta" | "publicada" | "rejeitada" | "pendente";
  summary: string;
  shortfalls: SpecialtyShortfall[];
  proposalId?: string;
}

export interface OptimizationProposal {
  id: string;
  title: string;
  patientId: string;
  specialtyId: string;
  summary: string;
  rationale: string;
  impact: ImpactLevel;
  impactReason: string;
  status: "pending" | "approved" | "rejected" | "awaiting_manager";
  createdAt: string;
  /** Target slots that will become scheduled when approved */
  targetAppointmentIds: string[];
  /** Optional move hint for reschedule proposals */
  movesExistingSession?: {
    appointmentId: string;
    fromDay: DayOfWeek;
    fromHour: number;
    toDay: DayOfWeek;
    toHour: number;
  };
}

export type PendingIssueType =
  | "conflict"
  | "proposal"
  | "availability"
  | "import_flag"
  | "approval_request";

export type PendingIssueOrigin = "Agenda" | "Motor" | "Importação" | "Cadastro";

export interface PendingIssue {
  id: string;
  type: PendingIssueType;
  priority: "alta" | "media" | "baixa";
  origin: PendingIssueOrigin;
  title: string;
  description: string;
  targetPath: string;
  targetSlotId?: string;
  proposalId?: string;
  resolved: boolean;
}

export interface ImportFlag {
  id: string;
  severity: "bloqueante" | "aviso";
  sourceFile: string;
  entityLabel: string;
  field: string;
  question: string;
  currentValue: string;
  options: string[];
  resolvedValue?: string;
  resolved: boolean;
}

export interface ImportBatchFile {
  name: string;
  format: "CSV" | "XLSX" | "PDF" | "DOCX";
  parser: "Parser tabular" | "Parser documental" | "OCR simulado";
  recordsExtracted: number;
}

export interface ImportBatch {
  id: string;
  createdAt: string;
  status: "em_revisao" | "pronto" | "consolidado";
  files: ImportBatchFile[];
  extractedCounts: {
    professionals: number;
    patients: number;
    appointments: number;
  };
  flags: ImportFlag[];
  humanSupportRequestedAt?: string;
}

export interface ClinicMemberPermissions {
  editClinic: boolean;
  manageRecords: boolean;
  approveLowImpact: boolean;
  approveMediumImpact: boolean;
}

export interface ClinicMember {
  id: string;
  name: string;
  email: string;
  role: WorkspaceRole;
  permissions: ClinicMemberPermissions;
  highImpactDelegation: boolean;
  delegatedBy?: string;
  delegatedAt?: string;
  invitedAt: string;
}

export interface DeletedItem {
  id: string;
  entityType: "appointment" | "patient" | "professional";
  label: string;
  detail: string;
  deletedAt: string;
  deletedBy: string;
  expiresAt: string;
  payload: Appointment | Patient | Professional;
}

export interface ScheduleVersion {
  version: string; // e.g. "v1.4"
  major: number;
  minor: number;
  updatedAt: string;
  updatedBy: string;
  summary: string;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  actor: string;
  origin: "Manual" | "Motor" | "IA";
  action: string;
  detail: string;
  version: string;
}

export interface Clinic {
  id: string;
  name: string;
  address: string;
  contactEmail: string;
  institutionalEmail: string;
  sizeBand: ClinicSizeBand;
  timezone: string;
  operatingDays: DayOfWeek[];
  operatingShifts: OperatingShift[];
  specialties: Specialty[];
  professionals: Professional[];
  patients: Patient[];
  careLinks: CareLink[];
  appointments: Appointment[];
  proposals: OptimizationProposal[];
  optimizationRuns: OptimizationRun[];
  pendingIssues: PendingIssue[];
  importBatches: ImportBatch[];
  members: ClinicMember[];
  deletedItems: DeletedItem[];
  scheduleVersion: ScheduleVersion;
  auditLog: AuditEvent[];
}

export type ViolationCode =
  | "OUTSIDE_CLINIC_HOURS"
  | "PATIENT_OVERLAP"
  | "PROFESSIONAL_OVERLAP"
  | "SPECIALTY_MISMATCH"
  | "OUTSIDE_PATIENT_AVAILABILITY"
  | "OUTSIDE_PROFESSIONAL_AVAILABILITY"
  | "CARE_LINK_BROKEN"
  | "FIXED_SESSION_LOCKED";

export interface ValidationViolation {
  code: ViolationCode;
  message: string;
}

export interface MoveValidationResult {
  valid: boolean;
  violations: ValidationViolation[];
  impact: ImpactLevel;
  impactReason: string;
  requiresManagerApproval: boolean;
}

export interface UndoEntry {
  clinicId: string;
  label: string;
  previousAppointments: Appointment[];
  previousVersion: ScheduleVersion;
  previousIssues: PendingIssue[];
}

export function formatHourSlot(hour: number): string {
  const start = String(hour).padStart(2, "0");
  const end = String(hour + 1).padStart(2, "0");
  return `${start}h–${end}h`;
}

export function slotKey(day: DayOfWeek, hour: number): string {
  return `${day}:${hour}`;
}

export function getClinicHours(clinic: Pick<Clinic, "operatingShifts">): number[] {
  const hours = new Set<number>();
  for (const shift of clinic.operatingShifts) {
    for (let h = shift.startHour; h < shift.endHour; h += 1) {
      hours.add(h);
    }
  }
  return Array.from(hours).sort((a, b) => a - b);
}

export function bumpScheduleVersion(
  current: ScheduleVersion,
  updatedBy: string,
  summary: string
): ScheduleVersion {
  const nextMinor = current.minor + 1;
  return {
    version: `v${current.major}.${nextMinor}`,
    major: current.major,
    minor: nextMinor,
    updatedAt: new Date().toISOString(),
    updatedBy,
    summary,
  };
}
