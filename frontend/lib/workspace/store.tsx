"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from "react";
import { DEFAULT_SPECIALTIES, INITIAL_CLINICS } from "./synthetic-fixtures";
import type {
  Appointment,
  Clinic,
  ClinicMember,
  ClinicMemberPermissions,
  ClinicSizeBand,
  DayOfWeek,
  DeletedItem,
  ImportBatch,
  MoveValidationResult,
  OperatingShift,
  OptimizationProposal,
  OptimizationRun,
  Patient,
  Professional,
  ScheduleViewMode,
  SpecialtyTint,
  UndoEntry,
  WorkspaceRole,
} from "./types";
import {
  DAY_FULL_LABELS,
  DAY_LABELS,
  bumpScheduleVersion,
  formatHourSlot,
} from "./types";
import {
  recomputeConflicts,
  validateAppointmentMove,
  validateNewManualAppointment,
  validateProposalApproval,
} from "./validator";
import type {
  AdmissionSimulationResult,
  PatientIntakeDraft,
  ProposedSlotAllocation,
} from "./admission-simulator";
import {
  canConsolidateImportBatch,
  createDemoImportBatch,
} from "./import-simulator";

const STORAGE_KEY = "gradeleve-workspace-v1";
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
export const MAX_MANAGERS_PER_CLINIC = 3;

function normalizeClinicSnapshot(clinic: Partial<Clinic>): Clinic {
  const fallback =
    INITIAL_CLINICS.find((c) => c.id === clinic.id) ?? INITIAL_CLINICS[1]!;
  return {
    ...fallback,
    ...clinic,
    optimizationRuns: Array.isArray(clinic.optimizationRuns)
      ? clinic.optimizationRuns
      : fallback.optimizationRuns,
    importBatches: Array.isArray(clinic.importBatches)
      ? clinic.importBatches
      : fallback.importBatches,
    members: Array.isArray(clinic.members) ? clinic.members : fallback.members,
    deletedItems: Array.isArray(clinic.deletedItems)
      ? clinic.deletedItems
      : fallback.deletedItems,
  };
}

interface WorkspaceState {
  clinics: Clinic[];
  activeClinicId: string;
  activeRole: WorkspaceRole;
  managerHasHighImpactDelegation: boolean;
  sidebarCollapsed: boolean;
  preferredScheduleView: ScheduleViewMode;
  undoStack: UndoEntry[];
  hydrated: boolean;
}

export interface CreateClinicInput {
  name: string;
  address: string;
  contactEmail: string;
  institutionalEmail: string;
  sizeBand: ClinicSizeBand;
  timezone: string;
  operatingDays: DayOfWeek[];
  operatingShifts: OperatingShift[];
}

export interface ActionFeedback {
  ok: boolean;
  message: string;
  validation?: MoveValidationResult;
}

type Action =
  | { type: "HYDRATE"; payload: Partial<WorkspaceState> }
  | { type: "SWITCH_CLINIC"; clinicId: string }
  | { type: "SET_ROLE"; role: WorkspaceRole }
  | { type: "TOGGLE_DELEGATION" }
  | { type: "TOGGLE_SIDEBAR" }
  | { type: "SET_SCHEDULE_VIEW"; view: ScheduleViewMode }
  | { type: "CREATE_CLINIC"; clinic: Clinic }
  | {
      type: "UPDATE_CLINIC";
      clinicId: string;
      updater: (clinic: Clinic) => Clinic;
      undo?: UndoEntry;
    }
  | { type: "UNDO_LAST_MOVE"; clinicId: string }
  | { type: "RESET_DEMO" };

function buildInitialState(): WorkspaceState {
  return {
    clinics: INITIAL_CLINICS,
    activeClinicId: INITIAL_CLINICS[0]!.id,
    activeRole: "gestor",
    managerHasHighImpactDelegation: false,
    sidebarCollapsed: false,
    preferredScheduleView: "clinica",
    undoStack: [],
    hydrated: false,
  };
}

function reducer(state: WorkspaceState, action: Action): WorkspaceState {
  switch (action.type) {
    case "HYDRATE":
      return {
        ...state,
        ...action.payload,
        hydrated: true,
      };
    case "SWITCH_CLINIC":
      if (!state.clinics.some((c) => c.id === action.clinicId)) return state;
      return { ...state, activeClinicId: action.clinicId };
    case "SET_ROLE":
      return { ...state, activeRole: action.role };
    case "TOGGLE_DELEGATION":
      return {
        ...state,
        managerHasHighImpactDelegation: !state.managerHasHighImpactDelegation,
      };
    case "TOGGLE_SIDEBAR":
      return { ...state, sidebarCollapsed: !state.sidebarCollapsed };
    case "SET_SCHEDULE_VIEW":
      return { ...state, preferredScheduleView: action.view };
    case "CREATE_CLINIC":
      return {
        ...state,
        clinics: [action.clinic, ...state.clinics],
        activeClinicId: action.clinic.id,
      };
    case "UPDATE_CLINIC":
      return {
        ...state,
        clinics: state.clinics.map((c) =>
          c.id === action.clinicId ? action.updater(c) : c
        ),
        undoStack: action.undo
          ? [...state.undoStack.slice(-9), action.undo]
          : state.undoStack,
      };
    case "UNDO_LAST_MOVE": {
      const idx = [...state.undoStack]
        .reverse()
        .findIndex((u) => u.clinicId === action.clinicId);
      if (idx === -1) return state;
      const realIndex = state.undoStack.length - 1 - idx;
      const entry = state.undoStack[realIndex]!;
      return {
        ...state,
        undoStack: state.undoStack.filter((_, i) => i !== realIndex),
        clinics: state.clinics.map((c) =>
          c.id === action.clinicId
            ? {
                ...c,
                appointments: entry.previousAppointments,
                scheduleVersion: entry.previousVersion,
                pendingIssues: entry.previousIssues,
              }
            : c
        ),
      };
    }
    case "RESET_DEMO":
      return {
        ...buildInitialState(),
        hydrated: true,
      };
    default:
      return state;
  }
}

interface WorkspaceContextValue {
  clinics: Clinic[];
  activeClinicId: string;
  activeClinic: Clinic;
  activeRole: WorkspaceRole;
  managerHasHighImpactDelegation: boolean;
  sidebarCollapsed: boolean;
  preferredScheduleView: ScheduleViewMode;
  hydrated: boolean;
  canUndoForClinic: (clinicId: string) => boolean;
  getClinicById: (clinicId: string) => Clinic | undefined;
  switchClinic: (clinicId: string) => void;
  setRole: (role: WorkspaceRole) => void;
  toggleDelegation: () => void;
  toggleSidebar: () => void;
  setScheduleView: (view: ScheduleViewMode) => void;
  createClinic: (input: CreateClinicInput) => Clinic;
  moveAppointment: (
    clinicId: string,
    appointmentId: string,
    target: { day: DayOfWeek; hour: number; professionalId?: string }
  ) => ActionFeedback;
  createManualAppointment: (
    clinicId: string,
    candidate: {
      patientId: string;
      professionalId: string;
      specialtyId: string;
      day: DayOfWeek;
      hour: number;
    }
  ) => ActionFeedback;
  deleteAppointment: (clinicId: string, appointmentId: string) => ActionFeedback;
  approveProposal: (clinicId: string, proposalId: string) => ActionFeedback;
  rejectProposal: (clinicId: string, proposalId: string) => ActionFeedback;
  resolvePendingIssue: (clinicId: string, issueId: string) => void;
  savePatient: (clinicId: string, patient: Patient) => ActionFeedback;
  softDeletePatient: (clinicId: string, patientId: string) => ActionFeedback;
  saveProfessional: (clinicId: string, professional: Professional) => ActionFeedback;
  softDeleteProfessional: (clinicId: string, professionalId: string) => ActionFeedback;
  upsertCareLink: (
    clinicId: string,
    link: { patientId: string; specialtyId: string; professionalId: string; mandatory: boolean }
  ) => ActionFeedback;
  removeCareLink: (clinicId: string, linkId: string) => void;
  commitOptimizedAdmission: (
    clinicId: string,
    draft: PatientIntakeDraft,
    simulation: AdmissionSimulationResult,
    decision: {
      mode: "full_proposal" | "partial_proposal" | "record_pending";
      alternativeLabel?: string;
    }
  ) => ActionFeedback & { patientId?: string };
  commitManualPatientAdmission: (
    clinicId: string,
    draft: PatientIntakeDraft,
    allocations: ProposedSlotAllocation[]
  ) => ActionFeedback & { patientId?: string };
  startImportBatch: (clinicId: string, fileNames?: string[]) => ImportBatch;
  resolveImportFlag: (
    clinicId: string,
    batchId: string,
    flagId: string,
    value: string
  ) => void;
  consolidateImportBatch: (clinicId: string, batchId: string) => ActionFeedback;
  requestHumanImportSupport: (
    clinicId: string,
    batchId: string,
    note: string
  ) => ActionFeedback;
  updateClinicSettings: (
    clinicId: string,
    updates: Partial<
      Pick<
        Clinic,
        | "name"
        | "address"
        | "contactEmail"
        | "institutionalEmail"
        | "sizeBand"
        | "timezone"
        | "operatingDays"
        | "operatingShifts"
      >
    >
  ) => ActionFeedback;
  addClinicSpecialty: (
    clinicId: string,
    specialty: { name: string; shortName: string; tint: SpecialtyTint }
  ) => ActionFeedback;
  inviteClinicManager: (
    clinicId: string,
    input: { name: string; email: string }
  ) => ActionFeedback;
  updateMemberPermissions: (
    clinicId: string,
    memberId: string,
    permissions: ClinicMemberPermissions
  ) => void;
  toggleMemberHighImpactDelegation: (
    clinicId: string,
    memberId: string
  ) => ActionFeedback;
  removeClinicManager: (clinicId: string, memberId: string) => ActionFeedback;
  restoreDeletedItem: (clinicId: string, deletedItemId: string) => ActionFeedback;
  undoLastMove: (clinicId: string) => ActionFeedback;
  resetDemoData: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function makeSlug(name: string): string {
  const base = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${base || "clinica"}-${Math.floor(100 + Math.random() * 900)}`;
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, buildInitialState);

  // Hydrate synthetic state from localStorage safely on client mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<WorkspaceState>;
        if (Array.isArray(parsed.clinics) && parsed.clinics.length > 0) {
          const migratedClinics = parsed.clinics.map((c) =>
            normalizeClinicSnapshot(c)
          );
          dispatch({
            type: "HYDRATE",
            payload: {
              clinics: migratedClinics,
              activeClinicId:
                parsed.activeClinicId &&
                migratedClinics.some((c) => c.id === parsed.activeClinicId)
                  ? parsed.activeClinicId
                  : migratedClinics[0]!.id,
              activeRole: parsed.activeRole === "gerente" ? "gerente" : "gestor",
              managerHasHighImpactDelegation: Boolean(
                parsed.managerHasHighImpactDelegation
              ),
              sidebarCollapsed: Boolean(parsed.sidebarCollapsed),
              preferredScheduleView: parsed.preferredScheduleView ?? "clinica",
            },
          });
          return;
        }
      }
    } catch {
      // Ignore corrupt storage and fall back to deterministic fixtures
    }
    dispatch({ type: "HYDRATE", payload: {} });
  }, []);

  // Persist changes back to localStorage
  useEffect(() => {
    if (!state.hydrated) return;
    try {
      const snapshot = {
        clinics: state.clinics,
        activeClinicId: state.activeClinicId,
        activeRole: state.activeRole,
        managerHasHighImpactDelegation: state.managerHasHighImpactDelegation,
        sidebarCollapsed: state.sidebarCollapsed,
        preferredScheduleView: state.preferredScheduleView,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore storage quota errors in restricted browsers
    }
  }, [
    state.hydrated,
    state.clinics,
    state.activeClinicId,
    state.activeRole,
    state.managerHasHighImpactDelegation,
    state.sidebarCollapsed,
    state.preferredScheduleView,
  ]);

  const getClinicById = useCallback(
    (clinicId: string) => state.clinics.find((c) => c.id === clinicId),
    [state.clinics]
  );

  const activeClinic =
    state.clinics.find((c) => c.id === state.activeClinicId) ??
    state.clinics[0]!;

  const switchClinic = useCallback((clinicId: string) => {
    dispatch({ type: "SWITCH_CLINIC", clinicId });
  }, []);

  const setRole = useCallback((role: WorkspaceRole) => {
    dispatch({ type: "SET_ROLE", role });
  }, []);

  const toggleDelegation = useCallback(() => {
    dispatch({ type: "TOGGLE_DELEGATION" });
  }, []);

  const toggleSidebar = useCallback(() => {
    dispatch({ type: "TOGGLE_SIDEBAR" });
  }, []);

  const setScheduleView = useCallback((view: ScheduleViewMode) => {
    dispatch({ type: "SET_SCHEDULE_VIEW", view });
  }, []);

  const createClinic = useCallback((input: CreateClinicInput): Clinic => {
    const id = makeSlug(input.name);
    const now = new Date().toISOString();
    const newClinic: Clinic = {
      id,
      name: input.name.trim(),
      address: input.address.trim(),
      contactEmail: input.contactEmail.trim(),
      institutionalEmail: input.institutionalEmail.trim(),
      sizeBand: input.sizeBand,
      timezone: input.timezone,
      operatingDays: [...input.operatingDays].sort((a, b) => a - b),
      operatingShifts: input.operatingShifts,
      specialties: DEFAULT_SPECIALTIES.slice(0, 3),
      professionals: [],
      patients: [],
      careLinks: [],
      appointments: [],
      proposals: [],
      optimizationRuns: [],
      pendingIssues: [],
      importBatches: [],
      members: [
        {
          id: `mem-gestor-${Date.now()}`,
          name: "Gestor Principal (exemplo)",
          email: input.institutionalEmail.trim() || input.contactEmail.trim(),
          role: "gestor",
          permissions: {
            editClinic: true,
            manageRecords: true,
            approveLowImpact: true,
            approveMediumImpact: true,
          },
          highImpactDelegation: true,
          invitedAt: now,
        },
      ],
      deletedItems: [],
      scheduleVersion: {
        version: "v1.0",
        major: 1,
        minor: 0,
        updatedAt: now,
        updatedBy: "Gestor (exemplo)",
        summary: "Configuração inicial concluída — sem atendimentos cadastrados.",
      },
      auditLog: [
        {
          id: `aud-${Date.now()}`,
          timestamp: now,
          actor: "Gestor (exemplo)",
          origin: "Manual",
          action: "Clínica criada",
          detail: "Onboarding mínimo (dados institucionais e funcionamento).",
          version: "v1.0",
        },
      ],
    };

    dispatch({ type: "CREATE_CLINIC", clinic: newClinic });
    return newClinic;
  }, []);

  const moveAppointment = useCallback(
    (
      clinicId: string,
      appointmentId: string,
      target: { day: DayOfWeek; hour: number; professionalId?: string }
    ): ActionFeedback => {
      const clinic = state.clinics.find((c) => c.id === clinicId);
      if (!clinic) {
        return { ok: false, message: "Clínica não encontrada." };
      }

      const validation = validateAppointmentMove(clinic, appointmentId, target, {
        role: state.activeRole,
        managerHasHighImpactDelegation: state.managerHasHighImpactDelegation,
      });

      if (!validation.valid) {
        return {
          ok: false,
          message: validation.violations[0]?.message ?? "Movimento inválido.",
          validation,
        };
      }

      if (validation.requiresManagerApproval) {
        return {
          ok: false,
          message:
            "Esta alteração é de alto impacto e requer aprovação do Gestor (ou delegação ativa).",
          validation,
        };
      }

      const apt = clinic.appointments.find((a) => a.id === appointmentId)!;
      const actor =
        state.activeRole === "gestor" ? "Gestor (exemplo)" : "Gerente (exemplo)";

      dispatch({
        type: "UPDATE_CLINIC",
        clinicId,
        undo: {
          clinicId,
          label: `Mover sessão de ${DAY_LABELS[apt.day]} ${formatHourSlot(apt.hour)}`,
          previousAppointments: clinic.appointments,
          previousVersion: clinic.scheduleVersion,
          previousIssues: clinic.pendingIssues,
        },
        updater: (c) => {
          const moved = c.appointments.map((item) =>
            item.id === appointmentId
              ? {
                  ...item,
                  day: target.day,
                  hour: target.hour,
                  professionalId: target.professionalId ?? item.professionalId,
                }
              : item
          );
          const recomputed = recomputeConflicts(
            moved,
            c.patients,
            c.professionals
          );
          const stillConflicted = recomputed.some(
            (a) => a.kind === "scheduled" && a.status === "conflict"
          );
          const nextIssues = c.pendingIssues.map((issue) =>
            issue.type === "conflict" && !stillConflicted
              ? { ...issue, resolved: true }
              : issue
          );
          const nextVersion = bumpScheduleVersion(
            c.scheduleVersion,
            actor,
            `Sessão movida para ${DAY_LABELS[target.day]} ${formatHourSlot(target.hour)}.`
          );

          return {
            ...c,
            appointments: recomputed,
            pendingIssues: nextIssues,
            scheduleVersion: nextVersion,
            auditLog: [
              {
                id: `aud-${Date.now()}`,
                timestamp: new Date().toISOString(),
                actor,
                origin: "Manual",
                action: "Horário atualizado",
                detail: `De ${DAY_LABELS[apt.day]} ${formatHourSlot(apt.hour)} para ${DAY_LABELS[target.day]} ${formatHourSlot(target.hour)} (impacto ${validation.impact}).`,
                version: nextVersion.version,
              },
              ...c.auditLog,
            ],
          };
        },
      });

      return {
        ok: true,
        message: `Horário atualizado para ${DAY_LABELS[target.day]}, ${formatHourSlot(target.hour)}.`,
        validation,
      };
    },
    [state.clinics, state.activeRole, state.managerHasHighImpactDelegation]
  );

  const createManualAppointment = useCallback(
    (
      clinicId: string,
      candidate: {
        patientId: string;
        professionalId: string;
        specialtyId: string;
        day: DayOfWeek;
        hour: number;
      }
    ): ActionFeedback => {
      const clinic = state.clinics.find((c) => c.id === clinicId);
      if (!clinic) {
        return { ok: false, message: "Clínica não encontrada." };
      }

      const validation = validateNewManualAppointment(clinic, candidate, {
        role: state.activeRole,
        managerHasHighImpactDelegation: state.managerHasHighImpactDelegation,
      });

      if (!validation.valid) {
        return {
          ok: false,
          message: validation.violations[0]?.message ?? "Conflito detectado.",
          validation,
        };
      }

      const actor =
        state.activeRole === "gestor" ? "Gestor (exemplo)" : "Gerente (exemplo)";
      const newApt: Appointment = {
        id: `apt-manual-${Date.now()}`,
        clinicId,
        patientId: candidate.patientId,
        professionalId: candidate.professionalId,
        specialtyId: candidate.specialtyId,
        day: candidate.day,
        hour: candidate.hour,
        durationHours: 1,
        kind: "scheduled",
        status: "active",
      };

      dispatch({
        type: "UPDATE_CLINIC",
        clinicId,
        undo: {
          clinicId,
          label: `Inserção manual em ${DAY_LABELS[candidate.day]} ${formatHourSlot(candidate.hour)}`,
          previousAppointments: clinic.appointments,
          previousVersion: clinic.scheduleVersion,
          previousIssues: clinic.pendingIssues,
        },
        updater: (c) => {
          const nextVersion = bumpScheduleVersion(
            c.scheduleVersion,
            actor,
            `Alocação manual em ${DAY_LABELS[candidate.day]} ${formatHourSlot(candidate.hour)}.`
          );
          const recomputed = recomputeConflicts(
            [...c.appointments, newApt],
            c.patients,
            c.professionals
          );
          return {
            ...c,
            appointments: recomputed,
            scheduleVersion: nextVersion,
            auditLog: [
              {
                id: `aud-${Date.now()}`,
                timestamp: new Date().toISOString(),
                actor,
                origin: "Manual",
                action: "Alocação manual (sem solver)",
                detail: `Nova sessão criada em ${DAY_LABELS[candidate.day]} ${formatHourSlot(candidate.hour)}.`,
                version: nextVersion.version,
              },
              ...c.auditLog,
            ],
          };
        },
      });

      return {
        ok: true,
        message: "Atendimento criado com validação manual (sem acionar o motor).",
        validation,
      };
    },
    [state.clinics, state.activeRole, state.managerHasHighImpactDelegation]
  );

  const deleteAppointment = useCallback(
    (clinicId: string, appointmentId: string): ActionFeedback => {
      const clinic = state.clinics.find((c) => c.id === clinicId);
      if (!clinic) return { ok: false, message: "Clínica não encontrada." };
      const apt = clinic.appointments.find((a) => a.id === appointmentId);
      if (!apt) return { ok: false, message: "Sessão não encontrada." };

      const actor =
        state.activeRole === "gestor" ? "Gestor (exemplo)" : "Gerente (exemplo)";

      dispatch({
        type: "UPDATE_CLINIC",
        clinicId,
        undo: {
          clinicId,
          label: `Remover sessão de ${DAY_LABELS[apt.day]} ${formatHourSlot(apt.hour)}`,
          previousAppointments: clinic.appointments,
          previousVersion: clinic.scheduleVersion,
          previousIssues: clinic.pendingIssues,
        },
        updater: (c) => {
          const remaining = c.appointments.filter((a) => a.id !== appointmentId);
          const recomputed = recomputeConflicts(
            remaining,
            c.patients,
            c.professionals
          );
          const stillConflicted = recomputed.some(
            (a) => a.kind === "scheduled" && a.status === "conflict"
          );
          const nextIssues = c.pendingIssues.map((issue) =>
            issue.type === "conflict" && !stillConflicted
              ? { ...issue, resolved: true }
              : issue
          );
          const nextVersion = bumpScheduleVersion(
            c.scheduleVersion,
            actor,
            `Sessão removida de ${DAY_LABELS[apt.day]} ${formatHourSlot(apt.hour)}.`
          );
          const now = new Date();
          const pat = c.patients.find((p) => p.id === apt.patientId);
          const prof = c.professionals.find((p) => p.id === apt.professionalId);
          const spec = c.specialties.find((s) => s.id === apt.specialtyId);
          const deletedEntry: DeletedItem = {
            id: `del-apt-${Date.now()}`,
            entityType: "appointment",
            label: `Sessão · ${pat?.name ?? "Paciente"} (${spec?.name ?? "Terapia"})`,
            detail: `${DAY_FULL_LABELS[apt.day]}, ${formatHourSlot(apt.hour)} com ${prof?.name ?? "Profissional"}.`,
            deletedAt: now.toISOString(),
            deletedBy: actor,
            expiresAt: new Date(now.getTime() + THIRTY_DAYS_MS).toISOString(),
            payload: apt,
          };
          return {
            ...c,
            appointments: recomputed,
            pendingIssues: nextIssues,
            deletedItems: [deletedEntry, ...c.deletedItems],
            scheduleVersion: nextVersion,
            auditLog: [
              {
                id: `aud-${Date.now()}`,
                timestamp: now.toISOString(),
                actor,
                origin: "Manual",
                action: "Sessão removida",
                detail: `Horário ${DAY_LABELS[apt.day]} ${formatHourSlot(apt.hour)} movido para recuperação (30 dias).`,
                version: nextVersion.version,
              },
              ...c.auditLog,
            ],
          };
        },
      });

      return {
        ok: true,
        message: "Sessão removida da grade atual (use Desfazer para reverter).",
      };
    },
    [state.clinics, state.activeRole]
  );

  const approveProposal = useCallback(
    (clinicId: string, proposalId: string): ActionFeedback => {
      const clinic = state.clinics.find((c) => c.id === clinicId);
      if (!clinic) return { ok: false, message: "Clínica não encontrada." };
      const proposal = clinic.proposals.find((p) => p.id === proposalId);
      if (!proposal) return { ok: false, message: "Proposta não encontrada." };

      const auth = validateProposalApproval(proposal, {
        role: state.activeRole,
        managerHasHighImpactDelegation: state.managerHasHighImpactDelegation,
      });

      if (!auth.canPublishDirectly) {
        // Record escalation to Gestor instead of publishing
        dispatch({
          type: "UPDATE_CLINIC",
          clinicId,
          updater: (c) => ({
            ...c,
            proposals: c.proposals.map((p) =>
              p.id === proposalId ? { ...p, status: "awaiting_manager" } : p
            ),
            pendingIssues: c.pendingIssues.some(
              (i) => i.type === "approval_request" && i.proposalId === proposalId
            )
              ? c.pendingIssues
              : [
                  {
                    id: `issue-appr-${proposalId}`,
                    type: "approval_request",
                    priority: "alta",
                    origin: "Motor",
                    title: `Aprovação solicitada · ${proposal.title}`,
                    description:
                      "Gerente encaminhou esta proposta de alto impacto para decisão do Gestor.",
                    targetPath: `/app/${clinicId}/schedule?focus=${proposal.targetAppointmentIds[0] ?? ""}`,
                    targetSlotId: proposal.targetAppointmentIds[0],
                    proposalId,
                    resolved: false,
                  },
                  ...c.pendingIssues,
                ],
          }),
        });
        return {
          ok: true,
          message:
            "Solicitação encaminhada ao Gestor. A grade vigente permanece inalterada.",
        };
      }

      const actor =
        state.activeRole === "gestor"
          ? "Gestor (exemplo)"
          : "Gerente delegado (exemplo)";

      dispatch({
        type: "UPDATE_CLINIC",
        clinicId,
        undo: {
          clinicId,
          label: `Aprovar ${proposal.title}`,
          previousAppointments: clinic.appointments,
          previousVersion: clinic.scheduleVersion,
          previousIssues: clinic.pendingIssues,
        },
        updater: (c) => {
          const promoted = c.appointments.map((apt) =>
            proposal.targetAppointmentIds.includes(apt.id)
              ? { ...apt, kind: "scheduled" as const, proposalId: undefined }
              : apt
          );
          const nextVersion = bumpScheduleVersion(
            c.scheduleVersion,
            actor,
            `Proposta publicada: ${proposal.title}.`
          );
          return {
            ...c,
            appointments: recomputeConflicts(
              promoted,
              c.patients,
              c.professionals
            ),
            proposals: c.proposals.map((p) =>
              p.id === proposalId ? { ...p, status: "approved" } : p
            ),
            pendingIssues: c.pendingIssues.map((i) =>
              i.proposalId === proposalId ? { ...i, resolved: true } : i
            ),
            scheduleVersion: nextVersion,
            auditLog: [
              {
                id: `aud-${Date.now()}`,
                timestamp: new Date().toISOString(),
                actor,
                origin: "Motor",
                action: "Proposta aprovada e publicada",
                detail: proposal.summary,
                version: nextVersion.version,
              },
              ...c.auditLog,
            ],
          };
        },
      });

      return {
        ok: true,
        message: "Proposta confirmada e publicada na grade vigente.",
      };
    },
    [state.clinics, state.activeRole, state.managerHasHighImpactDelegation]
  );

  const rejectProposal = useCallback(
    (clinicId: string, proposalId: string): ActionFeedback => {
      const clinic = state.clinics.find((c) => c.id === clinicId);
      if (!clinic) return { ok: false, message: "Clínica não encontrada." };
      const proposal = clinic.proposals.find((p) => p.id === proposalId);
      if (!proposal) return { ok: false, message: "Proposta não encontrada." };

      const actor =
        state.activeRole === "gestor" ? "Gestor (exemplo)" : "Gerente (exemplo)";

      dispatch({
        type: "UPDATE_CLINIC",
        clinicId,
        undo: {
          clinicId,
          label: `Rejeitar ${proposal.title}`,
          previousAppointments: clinic.appointments,
          previousVersion: clinic.scheduleVersion,
          previousIssues: clinic.pendingIssues,
        },
        updater: (c) => ({
          ...c,
          appointments: c.appointments.filter(
            (a) => !proposal.targetAppointmentIds.includes(a.id)
          ),
          proposals: c.proposals.map((p) =>
            p.id === proposalId ? { ...p, status: "rejected" } : p
          ),
          pendingIssues: c.pendingIssues.map((i) =>
            i.proposalId === proposalId ? { ...i, resolved: true } : i
          ),
          auditLog: [
            {
              id: `aud-${Date.now()}`,
              timestamp: new Date().toISOString(),
              actor,
              origin: "Manual",
              action: "Proposta rejeitada",
              detail: `${proposal.title} descartada sem alterar atendimentos vigentes.`,
              version: c.scheduleVersion.version,
            },
            ...c.auditLog,
          ],
        }),
      });

      return {
        ok: true,
        message: "Proposta rejeitada. A agenda vigente foi preservada.",
      };
    },
    [state.clinics, state.activeRole]
  );

  const resolvePendingIssue = useCallback((clinicId: string, issueId: string) => {
    dispatch({
      type: "UPDATE_CLINIC",
      clinicId,
      updater: (c) => ({
        ...c,
        pendingIssues: c.pendingIssues.map((i) =>
          i.id === issueId ? { ...i, resolved: true } : i
        ),
      }),
    });
  }, []);

  // === SLICE 3: Patients, Professionals, CareLinks & Admission ===
  const savePatient = useCallback(
    (clinicId: string, patient: Patient): ActionFeedback => {
      if (!patient.name.trim()) {
        return { ok: false, message: "Informe o nome do paciente." };
      }
      const actor =
        state.activeRole === "gestor" ? "Gestor (exemplo)" : "Gerente (exemplo)";
      dispatch({
        type: "UPDATE_CLINIC",
        clinicId,
        updater: (c) => {
          const exists = c.patients.some((p) => p.id === patient.id);
          const nextPatients = exists
            ? c.patients.map((p) => (p.id === patient.id ? patient : p))
            : [...c.patients, patient];
          return {
            ...c,
            patients: nextPatients,
            auditLog: [
              {
                id: `aud-${Date.now()}`,
                timestamp: new Date().toISOString(),
                actor,
                origin: "Manual",
                action: exists ? "Ficha de paciente atualizada" : "Paciente cadastrado",
                detail: `${patient.name} (${patient.requirements.reduce((s, r) => s + r.hoursPerWeek, 0)} h/sem).`,
                version: c.scheduleVersion.version,
              },
              ...c.auditLog,
            ],
          };
        },
      });
      return { ok: true, message: `Ficha de ${patient.name} salva.` };
    },
    [state.activeRole]
  );

  const softDeletePatient = useCallback(
    (clinicId: string, patientId: string): ActionFeedback => {
      const clinic = state.clinics.find((c) => c.id === clinicId);
      const patient = clinic?.patients.find((p) => p.id === patientId);
      if (!clinic || !patient) {
        return { ok: false, message: "Paciente não encontrado." };
      }
      const actor =
        state.activeRole === "gestor" ? "Gestor (exemplo)" : "Gerente (exemplo)";
      const now = new Date();
      const deletedEntry: DeletedItem = {
        id: `del-pat-${Date.now()}`,
        entityType: "patient",
        label: `Paciente · ${patient.name}`,
        detail: `${patient.requirements.reduce((s, r) => s + r.hoursPerWeek, 0)} h/sem solicitadas.`,
        deletedAt: now.toISOString(),
        deletedBy: actor,
        expiresAt: new Date(now.getTime() + THIRTY_DAYS_MS).toISOString(),
        payload: patient,
      };
      dispatch({
        type: "UPDATE_CLINIC",
        clinicId,
        updater: (c) => ({
          ...c,
          patients: c.patients.filter((p) => p.id !== patientId),
          appointments: c.appointments.filter((a) => a.patientId !== patientId),
          careLinks: c.careLinks.filter((l) => l.patientId !== patientId),
          deletedItems: [deletedEntry, ...c.deletedItems],
          auditLog: [
            {
              id: `aud-${Date.now()}`,
              timestamp: now.toISOString(),
              actor,
              origin: "Manual",
              action: "Paciente movido para lixeira",
              detail: `${patient.name} disponível para recuperação por 30 dias.`,
              version: c.scheduleVersion.version,
            },
            ...c.auditLog,
          ],
        }),
      });
      return {
        ok: true,
        message: `${patient.name} movido para a lixeira (recuperável por 30 dias).`,
      };
    },
    [state.clinics, state.activeRole]
  );

  const saveProfessional = useCallback(
    (clinicId: string, professional: Professional): ActionFeedback => {
      if (!professional.name.trim()) {
        return { ok: false, message: "Informe o nome do profissional." };
      }
      const actor =
        state.activeRole === "gestor" ? "Gestor (exemplo)" : "Gerente (exemplo)";
      dispatch({
        type: "UPDATE_CLINIC",
        clinicId,
        updater: (c) => {
          const exists = c.professionals.some((p) => p.id === professional.id);
          const nextProfs = exists
            ? c.professionals.map((p) =>
                p.id === professional.id ? professional : p
              )
            : [...c.professionals, professional];
          return {
            ...c,
            professionals: nextProfs,
            auditLog: [
              {
                id: `aud-${Date.now()}`,
                timestamp: new Date().toISOString(),
                actor,
                origin: "Manual",
                action: exists
                  ? "Ficha de profissional atualizada"
                  : "Profissional cadastrado",
                detail: `${professional.name} (${professional.contractedHoursPerWeek} h/sem).`,
                version: c.scheduleVersion.version,
              },
              ...c.auditLog,
            ],
          };
        },
      });
      return { ok: true, message: `Ficha de ${professional.name} salva.` };
    },
    [state.activeRole]
  );

  const softDeleteProfessional = useCallback(
    (clinicId: string, professionalId: string): ActionFeedback => {
      const clinic = state.clinics.find((c) => c.id === clinicId);
      const prof = clinic?.professionals.find((p) => p.id === professionalId);
      if (!clinic || !prof) {
        return { ok: false, message: "Profissional não encontrado." };
      }
      const actor =
        state.activeRole === "gestor" ? "Gestor (exemplo)" : "Gerente (exemplo)";
      const now = new Date();
      const deletedEntry: DeletedItem = {
        id: `del-prof-${Date.now()}`,
        entityType: "professional",
        label: `Profissional · ${prof.name}`,
        detail: `${prof.roleTitle} · ${prof.contractedHoursPerWeek} h/sem.`,
        deletedAt: now.toISOString(),
        deletedBy: actor,
        expiresAt: new Date(now.getTime() + THIRTY_DAYS_MS).toISOString(),
        payload: prof,
      };
      dispatch({
        type: "UPDATE_CLINIC",
        clinicId,
        updater: (c) => ({
          ...c,
          professionals: c.professionals.filter((p) => p.id !== professionalId),
          appointments: c.appointments.filter(
            (a) => a.professionalId !== professionalId
          ),
          careLinks: c.careLinks.filter((l) => l.professionalId !== professionalId),
          deletedItems: [deletedEntry, ...c.deletedItems],
          auditLog: [
            {
              id: `aud-${Date.now()}`,
              timestamp: now.toISOString(),
              actor,
              origin: "Manual",
              action: "Profissional movido para lixeira",
              detail: `${prof.name} disponível para recuperação por 30 dias.`,
              version: c.scheduleVersion.version,
            },
            ...c.auditLog,
          ],
        }),
      });
      return {
        ok: true,
        message: `${prof.name} movido para a lixeira (recuperável por 30 dias).`,
      };
    },
    [state.clinics, state.activeRole]
  );

  const upsertCareLink = useCallback(
    (
      clinicId: string,
      link: {
        patientId: string;
        specialtyId: string;
        professionalId: string;
        mandatory: boolean;
      }
    ): ActionFeedback => {
      dispatch({
        type: "UPDATE_CLINIC",
        clinicId,
        updater: (c) => {
          const existing = c.careLinks.find(
            (l) =>
              l.patientId === link.patientId &&
              l.specialtyId === link.specialtyId
          );
          const nextLinks = existing
            ? c.careLinks.map((l) =>
                l.id === existing.id
                  ? {
                      ...l,
                      professionalId: link.professionalId,
                      mandatory: link.mandatory,
                    }
                  : l
              )
            : [
                ...c.careLinks,
                {
                  id: `cl-${Date.now()}`,
                  ...link,
                },
              ];
          return { ...c, careLinks: nextLinks };
        },
      });
      return { ok: true, message: "Vínculo terapêutico atualizado." };
    },
    []
  );

  const removeCareLink = useCallback((clinicId: string, linkId: string) => {
    dispatch({
      type: "UPDATE_CLINIC",
      clinicId,
      updater: (c) => ({
        ...c,
        careLinks: c.careLinks.filter((l) => l.id !== linkId),
      }),
    });
  }, []);

  const commitOptimizedAdmission = useCallback(
    (
      clinicId: string,
      draft: PatientIntakeDraft,
      simulation: AdmissionSimulationResult,
      decision: {
        mode: "full_proposal" | "partial_proposal" | "record_pending";
        alternativeLabel?: string;
      }
    ): ActionFeedback & { patientId?: string } => {
      const clinic = state.clinics.find((c) => c.id === clinicId);
      if (!clinic) return { ok: false, message: "Clínica não encontrada." };

      const now = new Date().toISOString();
      const patientId = `pac-${Date.now()}`;
      const newPatient: Patient = {
        id: patientId,
        name: draft.name.trim() || "Paciente Novo",
        preferredName: draft.preferredName.trim() || undefined,
        guardianName: draft.guardianName.trim() || undefined,
        contactInfo: draft.contactInfo.trim() || undefined,
        active: true,
        requirements: draft.requirements,
        availability: draft.availability,
      };

      const newLinks = Object.entries(draft.linkedProfessionals)
        .filter(([, profId]) => Boolean(profId))
        .map(([specialtyId, professionalId], idx) => ({
          id: `cl-${Date.now()}-${idx}`,
          patientId,
          specialtyId,
          professionalId,
          mandatory: true,
        }));

      const createProposalSlots =
        decision.mode === "full_proposal" ||
        decision.mode === "partial_proposal";
      const proposalId = createProposalSlots ? `prop-${Date.now()}` : undefined;
      const newProposalApts: Appointment[] = createProposalSlots
        ? simulation.proposedSlots.map((slot, idx) => ({
            id: `apt-prop-${Date.now()}-${idx}`,
            clinicId,
            patientId,
            professionalId: slot.professionalId,
            specialtyId: slot.specialtyId,
            day: slot.day,
            hour: slot.hour,
            durationHours: 1,
            kind: "proposal",
            status: "active",
            proposalId,
          }))
        : [];

      const newProposal: OptimizationProposal | null =
        createProposalSlots && proposalId
          ? {
              id: proposalId,
              title:
                decision.mode === "full_proposal"
                  ? `Admissão integral · ${newPatient.name}`
                  : `Oferta parcial · ${newPatient.name}`,
              patientId,
              specialtyId:
                draft.requirements[0]?.specialtyId ??
                clinic.specialties[0]?.id ??
                "psicologia",
              summary: simulation.summary,
              rationale:
                decision.alternativeLabel ??
                "Proposta gerada pelo motor sintético aguardando validação e publicação.",
              impact: decision.mode === "full_proposal" ? "baixo" : "medio",
              impactReason:
                decision.mode === "full_proposal"
                  ? "Inserção integral em janelas livres sem alterar sessões vigentes."
                  : "Oferta parcial com déficit restante registrado em pendências.",
              status: "pending",
              createdAt: now,
              targetAppointmentIds: newProposalApts.map((a) => a.id),
            }
          : null;

      const newRun: OptimizationRun = {
        id: `run-${Date.now()}`,
        patientId,
        patientName: newPatient.name,
        createdAt: now,
        jobStatus: "completed",
        solverStatus: simulation.solverStatus,
        domainStatus: simulation.domainStatus,
        scheduleState: newProposal ? "proposta" : "pendente",
        summary: decision.alternativeLabel
          ? `${simulation.summary} Decisão: ${decision.alternativeLabel}.`
          : simulation.summary,
        shortfalls: simulation.shortfalls,
        proposalId,
      };

      const actor =
        state.activeRole === "gestor" ? "Gestor (exemplo)" : "Gerente (exemplo)";

      dispatch({
        type: "UPDATE_CLINIC",
        clinicId,
        updater: (c) => ({
          ...c,
          patients: [...c.patients, newPatient],
          careLinks: [...c.careLinks, ...newLinks],
          appointments: [...c.appointments, ...newProposalApts],
          proposals: newProposal ? [newProposal, ...c.proposals] : c.proposals,
          optimizationRuns: [newRun, ...c.optimizationRuns],
          pendingIssues: [
            {
              id: `issue-adm-${Date.now()}`,
              type: newProposal ? "proposal" : "availability",
              priority: newProposal ? "media" : "alta",
              origin: "Motor",
              title: newProposal
                ? newProposal.title
                : `Demanda pendente · ${newPatient.name}`,
              description: decision.alternativeLabel
                ? `${decision.alternativeLabel} — ${simulation.summary}`
                : simulation.summary,
              targetPath: newProposal
                ? `/app/${clinicId}/schedule?focus=${newProposalApts[0]?.id ?? ""}`
                : `/app/${clinicId}/patients/${patientId}`,
              targetSlotId: newProposalApts[0]?.id,
              proposalId,
              resolved: false,
            },
            ...c.pendingIssues,
          ],
          auditLog: [
            {
              id: `aud-${Date.now()}`,
              timestamp: now,
              actor,
              origin: "Motor",
              action: "Admissão otimizada registrada",
              detail: `${newPatient.name}: ${newRun.summary}`,
              version: c.scheduleVersion.version,
            },
            ...c.auditLog,
          ],
        }),
      });

      return {
        ok: true,
        patientId,
        message: newProposal
          ? `Paciente ${newPatient.name} cadastrado com proposta pronta para revisão na agenda.`
          : `Paciente ${newPatient.name} cadastrado e pendência registrada sem alterar a grade.`,
      };
    },
    [state.clinics, state.activeRole]
  );

  const commitManualPatientAdmission = useCallback(
    (
      clinicId: string,
      draft: PatientIntakeDraft,
      allocations: ProposedSlotAllocation[]
    ): ActionFeedback & { patientId?: string } => {
      const clinic = state.clinics.find((c) => c.id === clinicId);
      if (!clinic) return { ok: false, message: "Clínica não encontrada." };

      const now = new Date().toISOString();
      const patientId = `pac-${Date.now()}`;
      const newPatient: Patient = {
        id: patientId,
        name: draft.name.trim() || "Paciente Novo",
        preferredName: draft.preferredName.trim() || undefined,
        guardianName: draft.guardianName.trim() || undefined,
        contactInfo: draft.contactInfo.trim() || undefined,
        active: true,
        requirements: draft.requirements,
        availability: draft.availability,
      };

      const actor =
        state.activeRole === "gestor" ? "Gestor (exemplo)" : "Gerente (exemplo)";
      const newApts: Appointment[] = allocations.map((slot, idx) => ({
        id: `apt-man-${Date.now()}-${idx}`,
        clinicId,
        patientId,
        professionalId: slot.professionalId,
        specialtyId: slot.specialtyId,
        day: slot.day,
        hour: slot.hour,
        durationHours: 1,
        kind: "scheduled",
        status: "active",
      }));

      dispatch({
        type: "UPDATE_CLINIC",
        clinicId,
        updater: (c) => {
          const nextVersion =
            newApts.length > 0
              ? bumpScheduleVersion(
                  c.scheduleVersion,
                  actor,
                  `Alocação manual na admissão de ${newPatient.name} (sem solver).`
                )
              : c.scheduleVersion;
          return {
            ...c,
            patients: [...c.patients, newPatient],
            appointments: recomputeConflicts(
              [...c.appointments, ...newApts],
              [...c.patients, newPatient],
              c.professionals
            ),
            scheduleVersion: nextVersion,
            auditLog: [
              {
                id: `aud-${Date.now()}`,
                timestamp: now,
                actor,
                origin: "Manual",
                action: "Admissão manual (sem solver)",
                detail: `${newPatient.name} cadastrado com ${newApts.length} horário(s) fixado(s) manualmente.`,
                version: nextVersion.version,
              },
              ...c.auditLog,
            ],
          };
        },
      });

      return {
        ok: true,
        patientId,
        message: `Paciente ${newPatient.name} cadastrado com alocação manual validada.`,
      };
    },
    [state.clinics, state.activeRole]
  );

  // === SLICE 4: Assisted Import, Settings, Governance & 30-Day Trash ===
  const startImportBatch = useCallback(
    (clinicId: string, fileNames?: string[]): ImportBatch => {
      const batch = createDemoImportBatch(fileNames);
      const actor =
        state.activeRole === "gestor" ? "Gestor (exemplo)" : "Gerente (exemplo)";
      dispatch({
        type: "UPDATE_CLINIC",
        clinicId,
        updater: (c) => ({
          ...c,
          importBatches: [batch, ...c.importBatches],
          auditLog: [
            {
              id: `aud-${Date.now()}`,
              timestamp: batch.createdAt,
              actor,
              origin: "IA",
              action: "Lote de importação extraído",
              detail: `${batch.files.length} arquivo(s) em staging com ${batch.flags.filter((f) => f.severity === "bloqueante").length} flag(s) bloqueante(s).`,
              version: c.scheduleVersion.version,
            },
            ...c.auditLog,
          ],
        }),
      });
      return batch;
    },
    [state.activeRole]
  );

  const resolveImportFlag = useCallback(
    (clinicId: string, batchId: string, flagId: string, value: string) => {
      dispatch({
        type: "UPDATE_CLINIC",
        clinicId,
        updater: (c) => ({
          ...c,
          importBatches: c.importBatches.map((b) => {
            if (b.id !== batchId) return b;
            const nextFlags = b.flags.map((f) =>
              f.id === flagId
                ? { ...f, resolved: true, resolvedValue: value }
                : f
            );
            const allBlockingDone = nextFlags
              .filter((f) => f.severity === "bloqueante")
              .every((f) => f.resolved);
            return {
              ...b,
              flags: nextFlags,
              status:
                b.status === "consolidado"
                  ? "consolidado"
                  : allBlockingDone
                    ? "pronto"
                    : "em_revisao",
            };
          }),
        }),
      });
    },
    []
  );

  const consolidateImportBatch = useCallback(
    (clinicId: string, batchId: string): ActionFeedback => {
      const clinic = state.clinics.find((c) => c.id === clinicId);
      const batch = clinic?.importBatches.find((b) => b.id === batchId);
      if (!clinic || !batch) {
        return { ok: false, message: "Lote de importação não encontrado." };
      }
      if (!canConsolidateImportBatch(batch)) {
        return {
          ok: false,
          message:
            "Resolva todas as flags bloqueantes antes de consolidar a importação.",
        };
      }

      const actor =
        state.activeRole === "gestor" ? "Gestor (exemplo)" : "Gerente (exemplo)";
      const now = new Date().toISOString();

      dispatch({
        type: "UPDATE_CLINIC",
        clinicId,
        updater: (c) => {
          const nextVersion = bumpScheduleVersion(
            c.scheduleVersion,
            actor,
            `Lote ${batch.id} consolidado após revisão de flags.`
          );
          const importedPatient: Patient = {
            id: `pac-imp-${Date.now()}`,
            name: `Paciente Importado (${c.patients.length + 1})`,
            active: true,
            requirements: [
              {
                specialtyId: c.specialties[0]?.id ?? "psicologia",
                hoursPerWeek: 1,
              },
            ],
            availability: [
              { day: 3, hour: 13 },
              { day: 3, hour: 14 },
            ],
          };
          return {
            ...c,
            patients: [...c.patients, importedPatient],
            importBatches: c.importBatches.map((b) =>
              b.id === batchId ? { ...b, status: "consolidado" } : b
            ),
            pendingIssues: c.pendingIssues.map((i) =>
              i.type === "import_flag" ? { ...i, resolved: true } : i
            ),
            scheduleVersion: nextVersion,
            auditLog: [
              {
                id: `aud-${Date.now()}`,
                timestamp: now,
                actor,
                origin: "IA",
                action: "Lote consolidado",
                detail: `${batch.files.length} arquivo(s) revisados e consolidados na clínica.`,
                version: nextVersion.version,
              },
              ...c.auditLog,
            ],
          };
        },
      });

      return {
        ok: true,
        message: "Lote consolidado com sucesso após revisão das pendências.",
      };
    },
    [state.clinics, state.activeRole]
  );

  const requestHumanImportSupport = useCallback(
    (clinicId: string, batchId: string, note: string): ActionFeedback => {
      const now = new Date().toISOString();
      const actor =
        state.activeRole === "gestor" ? "Gestor (exemplo)" : "Gerente (exemplo)";
      dispatch({
        type: "UPDATE_CLINIC",
        clinicId,
        updater: (c) => ({
          ...c,
          importBatches: c.importBatches.map((b) =>
            b.id === batchId ? { ...b, humanSupportRequestedAt: now } : b
          ),
          auditLog: [
            {
              id: `aud-${Date.now()}`,
              timestamp: now,
              actor,
              origin: "Manual",
              action: "Assistência humana solicitada (simulação)",
              detail: `Lote ${batchId}: encaminhamento mínimo registrado sem anexos sensíveis. Nota: ${note || "sem observação adicional"}.`,
              version: c.scheduleVersion.version,
            },
            ...c.auditLog,
          ],
        }),
      });
      return {
        ok: true,
        message:
          "Solicitação registrada (simulação). Nenhum documento clínico foi enviado.",
      };
    },
    [state.activeRole]
  );

  const updateClinicSettings = useCallback(
    (
      clinicId: string,
      updates: Partial<
        Pick<
          Clinic,
          | "name"
          | "address"
          | "contactEmail"
          | "institutionalEmail"
          | "sizeBand"
          | "timezone"
          | "operatingDays"
          | "operatingShifts"
        >
      >
    ): ActionFeedback => {
      const actor =
        state.activeRole === "gestor" ? "Gestor (exemplo)" : "Gerente (exemplo)";
      dispatch({
        type: "UPDATE_CLINIC",
        clinicId,
        updater: (c) => ({
          ...c,
          ...updates,
          auditLog: [
            {
              id: `aud-${Date.now()}`,
              timestamp: new Date().toISOString(),
              actor,
              origin: "Manual",
              action: "Configurações da clínica atualizadas",
              detail: "Dados institucionais e/ou horários de funcionamento salvos.",
              version: c.scheduleVersion.version,
            },
            ...c.auditLog,
          ],
        }),
      });
      return { ok: true, message: "Configurações da clínica atualizadas." };
    },
    [state.activeRole]
  );

  const addClinicSpecialty = useCallback(
    (
      clinicId: string,
      specialty: { name: string; shortName: string; tint: SpecialtyTint }
    ): ActionFeedback => {
      const name = specialty.name.trim();
      if (!name) return { ok: false, message: "Informe o nome da especialidade." };
      const id = makeSlug(name);
      dispatch({
        type: "UPDATE_CLINIC",
        clinicId,
        updater: (c) => ({
          ...c,
          specialties: [
            ...c.specialties,
            {
              id,
              name,
              shortName: specialty.shortName.trim() || name.slice(0, 6),
              tint: specialty.tint,
            },
          ],
        }),
      });
      return { ok: true, message: `Especialidade “${name}” adicionada.` };
    },
    []
  );

  const inviteClinicManager = useCallback(
    (
      clinicId: string,
      input: { name: string; email: string }
    ): ActionFeedback => {
      const clinic = state.clinics.find((c) => c.id === clinicId);
      if (!clinic) return { ok: false, message: "Clínica não encontrada." };
      const currentManagers = clinic.members.filter((m) => m.role === "gerente");
      if (currentManagers.length >= MAX_MANAGERS_PER_CLINIC) {
        return {
          ok: false,
          message: `Limite máximo de ${MAX_MANAGERS_PER_CLINIC} gerentes por clínica atingido (regra D08).`,
        };
      }
      if (!input.name.trim() || !input.email.includes("@")) {
        return { ok: false, message: "Informe nome e e-mail válido para o convite." };
      }
      const now = new Date().toISOString();
      const newMember: ClinicMember = {
        id: `mem-ger-${Date.now()}`,
        name: input.name.trim(),
        email: input.email.trim(),
        role: "gerente",
        permissions: {
          editClinic: false,
          manageRecords: true,
          approveLowImpact: true,
          approveMediumImpact: false,
        },
        highImpactDelegation: false,
        invitedAt: now,
      };
      dispatch({
        type: "UPDATE_CLINIC",
        clinicId,
        updater: (c) => ({
          ...c,
          members: [...c.members, newMember],
          auditLog: [
            {
              id: `aud-${Date.now()}`,
              timestamp: now,
              actor: "Gestor (exemplo)",
              origin: "Manual",
              action: "Convite de gerente registrado",
              detail: `${newMember.name} (${newMember.email}) adicionado como Gerente.`,
              version: c.scheduleVersion.version,
            },
            ...c.auditLog,
          ],
        }),
      });
      return { ok: true, message: `Convite simulado registrado para ${newMember.email}.` };
    },
    [state.clinics]
  );

  const updateMemberPermissions = useCallback(
    (
      clinicId: string,
      memberId: string,
      permissions: ClinicMemberPermissions
    ) => {
      dispatch({
        type: "UPDATE_CLINIC",
        clinicId,
        updater: (c) => ({
          ...c,
          members: c.members.map((m) =>
            m.id === memberId ? { ...m, permissions } : m
          ),
        }),
      });
    },
    []
  );

  const toggleMemberHighImpactDelegation = useCallback(
    (clinicId: string, memberId: string): ActionFeedback => {
      const clinic = state.clinics.find((c) => c.id === clinicId);
      const member = clinic?.members.find((m) => m.id === memberId);
      if (!clinic || !member || member.role === "gestor") {
        return { ok: false, message: "Membro não elegível para delegação." };
      }
      const next = !member.highImpactDelegation;
      const now = new Date().toISOString();
      dispatch({
        type: "UPDATE_CLINIC",
        clinicId,
        updater: (c) => ({
          ...c,
          members: c.members.map((m) =>
            m.id === memberId
              ? {
                  ...m,
                  highImpactDelegation: next,
                  delegatedBy: next ? "Gestor Principal (exemplo)" : undefined,
                  delegatedAt: next ? now : undefined,
                }
              : m
          ),
          auditLog: [
            {
              id: `aud-${Date.now()}`,
              timestamp: now,
              actor: "Gestor Principal (exemplo)",
              origin: "Manual",
              action: next
                ? "Delegação de alto impacto concedida"
                : "Delegação de alto impacto revogada",
              detail: `${member.name}: ${next ? "permanente até revogação explícita (D15)." : "revogada."}`,
              version: c.scheduleVersion.version,
            },
            ...c.auditLog,
          ],
        }),
      });
      return {
        ok: true,
        message: next
          ? `Delegação de alto impacto concedida a ${member.name} (permanente até revogação).`
          : `Delegação de alto impacto revogada para ${member.name}.`,
      };
    },
    [state.clinics]
  );

  const removeClinicManager = useCallback(
    (clinicId: string, memberId: string): ActionFeedback => {
      const clinic = state.clinics.find((c) => c.id === clinicId);
      const member = clinic?.members.find((m) => m.id === memberId);
      if (!clinic || !member || member.role === "gestor") {
        return { ok: false, message: "Não é possível remover o Gestor principal." };
      }
      dispatch({
        type: "UPDATE_CLINIC",
        clinicId,
        updater: (c) => ({
          ...c,
          members: c.members.filter((m) => m.id !== memberId),
          auditLog: [
            {
              id: `aud-${Date.now()}`,
              timestamp: new Date().toISOString(),
              actor: "Gestor Principal (exemplo)",
              origin: "Manual",
              action: "Acesso de gerente revogado",
              detail: `${member.name} (${member.email}) removido da clínica.`,
              version: c.scheduleVersion.version,
            },
            ...c.auditLog,
          ],
        }),
      });
      return { ok: true, message: `Acesso de ${member.name} revogado.` };
    },
    [state.clinics]
  );

  const restoreDeletedItem = useCallback(
    (clinicId: string, deletedItemId: string): ActionFeedback => {
      const clinic = state.clinics.find((c) => c.id === clinicId);
      const item = clinic?.deletedItems.find((d) => d.id === deletedItemId);
      if (!clinic || !item) {
        return { ok: false, message: "Item não encontrado na lixeira." };
      }
      const actor =
        state.activeRole === "gestor" ? "Gestor (exemplo)" : "Gerente (exemplo)";
      const now = new Date().toISOString();

      if (item.entityType === "appointment") {
        const apt = item.payload as Appointment;
        const validation = validateNewManualAppointment(
          clinic,
          {
            patientId: apt.patientId,
            professionalId: apt.professionalId,
            specialtyId: apt.specialtyId,
            day: apt.day,
            hour: apt.hour,
          },
          {
            role: state.activeRole,
            managerHasHighImpactDelegation: state.managerHasHighImpactDelegation,
          }
        );
        if (!validation.valid) {
          return {
            ok: false,
            message: `Restauração bloqueada pela revalidação: ${validation.violations[0]?.message ?? "conflito na grade atual."}`,
            validation,
          };
        }

        dispatch({
          type: "UPDATE_CLINIC",
          clinicId,
          updater: (c) => {
            const nextVersion = bumpScheduleVersion(
              c.scheduleVersion,
              actor,
              `Sessão restaurada da lixeira (${DAY_LABELS[apt.day]} ${formatHourSlot(apt.hour)}).`
            );
            return {
              ...c,
              appointments: recomputeConflicts(
                [...c.appointments, { ...apt, status: "active", conflictNote: undefined }],
                c.patients,
                c.professionals
              ),
              deletedItems: c.deletedItems.filter((d) => d.id !== deletedItemId),
              scheduleVersion: nextVersion,
              auditLog: [
                {
                  id: `aud-${Date.now()}`,
                  timestamp: now,
                  actor,
                  origin: "Manual",
                  action: "Item restaurado da lixeira",
                  detail: `${item.label} revalidado e reinserido na versão ${nextVersion.version}.`,
                  version: nextVersion.version,
                },
                ...c.auditLog,
              ],
            };
          },
        });
        return { ok: true, message: `${item.label} revalidado e restaurado na agenda.` };
      }

      if (item.entityType === "patient") {
        const pat = item.payload as Patient;
        dispatch({
          type: "UPDATE_CLINIC",
          clinicId,
          updater: (c) => ({
            ...c,
            patients: [...c.patients, pat],
            deletedItems: c.deletedItems.filter((d) => d.id !== deletedItemId),
            auditLog: [
              {
                id: `aud-${Date.now()}`,
                timestamp: now,
                actor,
                origin: "Manual",
                action: "Paciente restaurado",
                detail: `${pat.name} restaurado da janela de 30 dias.`,
                version: c.scheduleVersion.version,
              },
              ...c.auditLog,
            ],
          }),
        });
        return { ok: true, message: `${item.label} restaurado.` };
      }

      const prof = item.payload as Professional;
      dispatch({
        type: "UPDATE_CLINIC",
        clinicId,
        updater: (c) => ({
          ...c,
          professionals: [...c.professionals, prof],
          deletedItems: c.deletedItems.filter((d) => d.id !== deletedItemId),
          auditLog: [
            {
              id: `aud-${Date.now()}`,
              timestamp: now,
              actor,
              origin: "Manual",
              action: "Profissional restaurado",
              detail: `${prof.name} restaurado da janela de 30 dias.`,
              version: c.scheduleVersion.version,
            },
            ...c.auditLog,
          ],
        }),
      });
      return { ok: true, message: `${item.label} restaurado.` };
    },
    [state.clinics, state.activeRole, state.managerHasHighImpactDelegation]
  );

  const canUndoForClinic = useCallback(
    (clinicId: string) => state.undoStack.some((u) => u.clinicId === clinicId),
    [state.undoStack]
  );

  const undoLastMove = useCallback(
    (clinicId: string): ActionFeedback => {
      if (!state.undoStack.some((u) => u.clinicId === clinicId)) {
        return { ok: false, message: "Não há alterações recentes para desfazer." };
      }
      dispatch({ type: "UNDO_LAST_MOVE", clinicId });
      return { ok: true, message: "Última alteração local desfeita." };
    },
    [state.undoStack]
  );

  const resetDemoData = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    dispatch({ type: "RESET_DEMO" });
  }, []);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      clinics: state.clinics,
      activeClinicId: state.activeClinicId,
      activeClinic,
      activeRole: state.activeRole,
      managerHasHighImpactDelegation: state.managerHasHighImpactDelegation,
      sidebarCollapsed: state.sidebarCollapsed,
      preferredScheduleView: state.preferredScheduleView,
      hydrated: state.hydrated,
      canUndoForClinic,
      getClinicById,
      switchClinic,
      setRole,
      toggleDelegation,
      toggleSidebar,
      setScheduleView,
      createClinic,
      moveAppointment,
      createManualAppointment,
      deleteAppointment,
      approveProposal,
      rejectProposal,
      resolvePendingIssue,
      savePatient,
      softDeletePatient,
      saveProfessional,
      softDeleteProfessional,
      upsertCareLink,
      removeCareLink,
      commitOptimizedAdmission,
      commitManualPatientAdmission,
      startImportBatch,
      resolveImportFlag,
      consolidateImportBatch,
      requestHumanImportSupport,
      updateClinicSettings,
      addClinicSpecialty,
      inviteClinicManager,
      updateMemberPermissions,
      toggleMemberHighImpactDelegation,
      removeClinicManager,
      restoreDeletedItem,
      undoLastMove,
      resetDemoData,
    }),
    [
      state.clinics,
      state.activeClinicId,
      activeClinic,
      state.activeRole,
      state.managerHasHighImpactDelegation,
      state.sidebarCollapsed,
      state.preferredScheduleView,
      state.hydrated,
      canUndoForClinic,
      getClinicById,
      switchClinic,
      setRole,
      toggleDelegation,
      toggleSidebar,
      setScheduleView,
      createClinic,
      moveAppointment,
      createManualAppointment,
      deleteAppointment,
      approveProposal,
      rejectProposal,
      resolvePendingIssue,
      savePatient,
      softDeletePatient,
      saveProfessional,
      softDeleteProfessional,
      upsertCareLink,
      removeCareLink,
      commitOptimizedAdmission,
      commitManualPatientAdmission,
      startImportBatch,
      resolveImportFlag,
      consolidateImportBatch,
      requestHumanImportSupport,
      updateClinicSettings,
      addClinicSpecialty,
      inviteClinicManager,
      updateMemberPermissions,
      toggleMemberHighImpactDelegation,
      removeClinicManager,
      restoreDeletedItem,
      undoLastMove,
      resetDemoData,
    ]
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider.");
  }
  return ctx;
}
