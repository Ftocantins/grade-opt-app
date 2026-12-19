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
  ClinicSizeBand,
  DayOfWeek,
  MoveValidationResult,
  OperatingShift,
  ScheduleViewMode,
  UndoEntry,
  WorkspaceRole,
} from "./types";
import {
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

const STORAGE_KEY = "gradeleve-workspace-v1";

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
          dispatch({
            type: "HYDRATE",
            payload: {
              clinics: parsed.clinics,
              activeClinicId:
                parsed.activeClinicId &&
                parsed.clinics.some((c) => c.id === parsed.activeClinicId)
                  ? parsed.activeClinicId
                  : parsed.clinics[0]!.id,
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
      pendingIssues: [],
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
                action: "Sessão removida",
                detail: `Horário ${DAY_LABELS[apt.day]} ${formatHourSlot(apt.hour)} removido (recuperação de 30 dias prevista no MVP).`,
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
