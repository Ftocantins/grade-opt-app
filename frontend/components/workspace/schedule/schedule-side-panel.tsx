"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  AlertTriangle,
  Check,
  Clock,
  Link2,
  Lock,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/lib/workspace/store";
import {
  DAY_FULL_LABELS,
  DAY_LABELS,
  formatHourSlot,
  getClinicHours,
  type Appointment,
  type Clinic,
  type DayOfWeek,
} from "@/lib/workspace/types";
import {
  validateAppointmentMove,
  validateNewManualAppointment,
  validateProposalApproval,
} from "@/lib/workspace/validator";

export type ScheduleSelection =
  | { type: "none" }
  | { type: "appointment"; appointmentId: string }
  | { type: "slot"; day: DayOfWeek; hour: number };

interface ScheduleSidePanelProps {
  clinic: Clinic;
  selection: ScheduleSelection;
  onSelectAppointment: (appointmentId: string) => void;
  onClearSelection: () => void;
  onAnnounce: (message: string) => void;
  onStartManualAtDefault: () => void;
}

/**
 * Right-hand contextual panel matching the "NOVO PACIENTE · Em revisão" card
 * in the approved landing calendar screenshot.
 * Adapts to: summary / scheduled session edit / proposal review / manual creation.
 */
export function ScheduleSidePanel({
  clinic,
  selection,
  onSelectAppointment,
  onClearSelection,
  onAnnounce,
  onStartManualAtDefault,
}: ScheduleSidePanelProps) {
  const {
    activeRole,
    managerHasHighImpactDelegation,
    canUndoForClinic,
    moveAppointment,
    createManualAppointment,
    deleteAppointment,
    approveProposal,
    rejectProposal,
    undoLastMove,
  } = useWorkspace();

  const hours = getClinicHours(clinic);
  const selectedAppointment: Appointment | undefined =
    selection.type === "appointment"
      ? clinic.appointments.find((a) => a.id === selection.appointmentId)
      : undefined;

  // Inline move/edit state (keyboard-accessible parity for drag-and-drop)
  const [editDay, setEditDay] = useState<DayOfWeek>(0);
  const [editHour, setEditHour] = useState<number>(hours[0] ?? 8);
  const [editProfId, setEditProfId] = useState<string>("");
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Inline manual appointment creation state (D13: validates without solver)
  const [newPatientId, setNewPatientId] = useState<string>(
    clinic.patients[0]?.id ?? ""
  );
  const [newSpecialtyId, setNewSpecialtyId] = useState<string>(
    clinic.specialties[0]?.id ?? ""
  );
  const [newProfId, setNewProfId] = useState<string>(
    clinic.professionals[0]?.id ?? ""
  );

  const {
    id: appointmentId,
    day: appointmentDay,
    hour: appointmentHour,
    professionalId: appointmentProfessionalId,
  } = selectedAppointment ?? {};

  useEffect(() => {
    setFeedback(null);
    if (
      appointmentDay !== undefined &&
      appointmentHour !== undefined &&
      appointmentProfessionalId !== undefined
    ) {
      setEditDay(appointmentDay);
      setEditHour(appointmentHour);
      setEditProfId(appointmentProfessionalId);
    }
  }, [appointmentId, appointmentDay, appointmentHour, appointmentProfessionalId]);

  useEffect(() => {
    setFeedback(null);
    if (!clinic.patients.some((p) => p.id === newPatientId)) {
      setNewPatientId(clinic.patients[0]?.id ?? "");
    }
    if (!clinic.specialties.some((s) => s.id === newSpecialtyId)) {
      setNewSpecialtyId(clinic.specialties[0]?.id ?? "");
    }
    const matchingProf =
      clinic.professionals.find((p) => p.specialtyIds.includes(newSpecialtyId)) ??
      clinic.professionals[0];
    if (matchingProf && !clinic.professionals.some((p) => p.id === newProfId)) {
      setNewProfId(matchingProf.id);
    }
  }, [clinic, newPatientId, newSpecialtyId, newProfId]);

  const pendingProposals = clinic.proposals.filter(
    (p) => p.status === "pending" || p.status === "awaiting_manager"
  );

  const canUndo = canUndoForClinic(clinic.id);

  // === CASE 1: Proposal slot selected ===
  if (selectedAppointment && selectedAppointment.kind === "proposal") {
    const proposal = clinic.proposals.find(
      (p) => p.id === selectedAppointment.proposalId
    );
    const patient = clinic.patients.find(
      (p) => p.id === selectedAppointment.patientId
    );
    const prof = clinic.professionals.find(
      (p) => p.id === selectedAppointment.professionalId
    );
    const spec = clinic.specialties.find(
      (s) => s.id === selectedAppointment.specialtyId
    );
    const auth = proposal
      ? validateProposalApproval(proposal, {
          role: activeRole,
          managerHasHighImpactDelegation,
        })
      : {
          canPublishDirectly: true,
          requiresManagerApproval: false,
          message: "Pronta para revisão.",
        };

    const handleApprove = () => {
      if (!proposal) return;
      const res = approveProposal(clinic.id, proposal.id);
      setFeedback(res);
      onAnnounce(res.message);
      if (res.ok && auth.canPublishDirectly) {
        onClearSelection();
      }
    };

    const handleReject = () => {
      if (!proposal) return;
      const res = rejectProposal(clinic.id, proposal.id);
      setFeedback(res);
      onAnnounce(res.message);
      if (res.ok) {
        onClearSelection();
      }
    };

    return (
      <aside
        aria-label="Detalhes da proposta de encaixe"
        className="flex flex-col justify-between rounded-[22px] border border-rule/80 bg-canvas p-5 shadow-subtle"
      >
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.04em] text-primary uppercase">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Proposta de encaixe
            </span>
            <button
              type="button"
              onClick={onClearSelection}
              aria-label="Fechar detalhes"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-secondary hover:bg-stone hover:text-ink cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 text-[0.6875rem] font-semibold uppercase ${
                  proposal?.impact === "alto"
                    ? "bg-error/12 text-error"
                    : proposal?.impact === "medio"
                      ? "bg-warning/15 text-warning"
                      : "bg-stage-base text-primary"
                }`}
              >
                Impacto {proposal?.impact ?? "baixo"}
              </span>
              {proposal?.status === "awaiting_manager" ? (
                <span className="rounded-full bg-warning/15 px-2.5 py-0.5 text-[0.6875rem] font-semibold text-warning">
                  Aguardando Gestor
                </span>
              ) : (
                <span className="rounded-full bg-stone px-2.5 py-0.5 text-[0.6875rem] font-medium text-secondary">
                  Em revisão
                </span>
              )}
            </div>

            <h3 className="mt-2.5 text-base font-semibold text-ink">
              {patient?.name ?? "Paciente"} · {spec?.name ?? "Terapia"}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-secondary">
              {proposal?.rationale}
            </p>
          </div>

          <div className="space-y-2 rounded-[14px] border border-primary/25 bg-stage-base/65 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink">
              <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>
                {DAY_LABELS[selectedAppointment.day]}{" "}
                {formatHourSlot(selectedAppointment.hour)} · {prof?.name}
              </span>
            </div>
            <p className="text-[0.75rem] leading-relaxed text-secondary">
              {proposal?.impactReason}
            </p>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-rule/75 bg-surface p-3 text-xs text-ink">
            {auth.requiresManagerApproval ? (
              <ShieldAlert
                className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                aria-hidden="true"
              />
            ) : (
              <Check
                className="mt-0.5 h-4 w-4 shrink-0 text-success"
                aria-hidden="true"
              />
            )}
            <p className="leading-relaxed">{auth.message}</p>
          </div>

          {feedback ? (
            <div
              role="status"
              className={`rounded-xl border px-3 py-2.5 text-xs ${
                feedback.ok
                  ? "border-success/30 bg-stage-base/60 text-ink"
                  : "border-error/30 bg-[#FDF3F2] text-error"
              }`}
            >
              {feedback.message}
            </div>
          ) : null}
        </div>

        <div className="mt-5 flex flex-col gap-2.5 border-t border-rule/75 pt-4">
          <Button
            type="button"
            variant="primary"
            size="compact"
            onClick={handleApprove}
            className="w-full"
          >
            {auth.canPublishDirectly
              ? "Confirmar e publicar"
              : "Solicitar aprovação do Gestor"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="compact"
            onClick={handleReject}
            className="w-full"
          >
            Rejeitar proposta
          </Button>
        </div>
      </aside>
    );
  }

  // === CASE 2: Scheduled / Conflict session selected ===
  if (selectedAppointment) {
    const patient = clinic.patients.find(
      (p) => p.id === selectedAppointment.patientId
    );
    const prof = clinic.professionals.find(
      (p) => p.id === selectedAppointment.professionalId
    );
    const spec = clinic.specialties.find(
      (s) => s.id === selectedAppointment.specialtyId
    );
    const hasLink = clinic.careLinks.some(
      (l) =>
        l.mandatory &&
        l.patientId === selectedAppointment.patientId &&
        l.specialtyId === selectedAppointment.specialtyId
    );

    const preview = validateAppointmentMove(
      clinic,
      selectedAppointment.id,
      {
        day: editDay,
        hour: editHour,
        professionalId: editProfId || selectedAppointment.professionalId,
      },
      { role: activeRole, managerHasHighImpactDelegation }
    );

    const hasChange =
      editDay !== selectedAppointment.day ||
      editHour !== selectedAppointment.hour ||
      (editProfId && editProfId !== selectedAppointment.professionalId);

    const handleMoveSubmit = (event: FormEvent) => {
      event.preventDefault();
      const res = moveAppointment(clinic.id, selectedAppointment.id, {
        day: editDay,
        hour: editHour,
        professionalId: editProfId || selectedAppointment.professionalId,
      });
      setFeedback(res);
      onAnnounce(res.message);
    };

    const handleDelete = () => {
      const res = deleteAppointment(clinic.id, selectedAppointment.id);
      setFeedback(res);
      onAnnounce(res.message);
      if (res.ok) onClearSelection();
    };

    return (
      <aside
        aria-label="Detalhes e edição do atendimento"
        className="flex flex-col justify-between rounded-[22px] border border-rule/80 bg-canvas p-5 shadow-subtle"
      >
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-xs font-semibold tracking-[0.04em] text-primary uppercase">
                Atendimento selecionado
              </span>
              <h3 className="mt-1 text-base font-semibold text-ink">
                {patient?.name ?? "Paciente"} · {spec?.name ?? "Terapia"}
              </h3>
              <p className="text-xs text-secondary">
                {DAY_FULL_LABELS[selectedAppointment.day]},{" "}
                {formatHourSlot(selectedAppointment.hour)} · {prof?.name}
              </p>
            </div>
            <button
              type="button"
              onClick={onClearSelection}
              aria-label="Fechar detalhes"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-secondary hover:bg-stone hover:text-ink cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 text-[0.6875rem]">
            {selectedAppointment.fixed ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-stone px-2.5 py-0.5 font-medium text-ink">
                <Lock className="h-3 w-3" aria-hidden="true" />
                Sessão fixa
              </span>
            ) : null}
            {hasLink ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-stage-base px-2.5 py-0.5 font-medium text-primary">
                <Link2 className="h-3 w-3" aria-hidden="true" />
                Vínculo obrigatório
              </span>
            ) : null}
          </div>

          {selectedAppointment.status === "conflict" ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-error/30 bg-[#FDF3F2] p-3.5 text-xs text-ink">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-error"
                aria-hidden="true"
              />
              <p className="leading-relaxed">
                <strong className="font-semibold text-error">
                  Conflito detectado:
                </strong>{" "}
                {selectedAppointment.conflictNote}
              </p>
            </div>
          ) : null}

          {/* Accessible keyboard/form alternative to drag-and-drop */}
          <form
            onSubmit={handleMoveSubmit}
            className="space-y-3 border-t border-rule/75 pt-4"
          >
            <p className="text-xs font-semibold text-ink">
              Mover horário / editar (alternativa ao arraste)
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1 text-xs">
                <span className="text-secondary">Dia</span>
                <select
                  value={editDay}
                  onChange={(e) => setEditDay(Number(e.target.value) as DayOfWeek)}
                  className="min-h-[40px] w-full rounded-xl border border-control-border bg-surface px-2.5 text-xs text-ink"
                >
                  {clinic.operatingDays.map((d) => (
                    <option key={d} value={d}>
                      {DAY_LABELS[d]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="text-secondary">Horário</span>
                <select
                  value={editHour}
                  onChange={(e) => setEditHour(Number(e.target.value))}
                  className="min-h-[40px] w-full rounded-xl border border-control-border bg-surface px-2.5 text-xs text-ink"
                >
                  {hours.map((h) => (
                    <option key={h} value={h}>
                      {formatHourSlot(h)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="text-secondary">Profissional</span>
              <select
                value={editProfId}
                onChange={(e) => setEditProfId(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-control-border bg-surface px-2.5 text-xs text-ink"
              >
                {clinic.professionals.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.roleTitle})
                  </option>
                ))}
              </select>
            </label>

            {hasChange ? (
              <div
                className={`rounded-xl border p-3 text-xs ${
                  preview.valid
                    ? "border-primary/25 bg-stage-base/55 text-ink"
                    : "border-error/30 bg-[#FDF3F2] text-error"
                }`}
              >
                {preview.valid ? (
                  <p>
                    <strong className="font-semibold">
                      Impacto {preview.impact}:
                    </strong>{" "}
                    {preview.impactReason}
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {preview.violations.map((v) => (
                      <li key={v.code}>• {v.message}</li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}

            {feedback ? (
              <div
                role="status"
                className={`rounded-xl border px-3 py-2 text-xs ${
                  feedback.ok
                    ? "border-success/30 bg-stage-base/60 text-ink"
                    : "border-error/30 bg-[#FDF3F2] text-error"
                }`}
              >
                {feedback.message}
              </div>
            ) : null}

            <Button
              type="submit"
              variant="primary"
              size="compact"
              disabled={!hasChange || !preview.valid || preview.requiresManagerApproval}
              className="w-full"
            >
              Confirmar alteração
            </Button>
          </form>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-rule/75 pt-4">
          {canUndo ? (
            <button
              type="button"
              onClick={() => {
                const res = undoLastMove(clinic.id);
                setFeedback(res);
                onAnnounce(res.message);
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-secondary hover:text-ink cursor-pointer"
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              Desfazer
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-error hover:underline cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Remover sessão
          </button>
        </div>
      </aside>
    );
  }

  // === CASE 3: Available/Empty slot selected — Manual Allocation (D13, no solver) ===
  if (selection.type === "slot") {
    const canCreate =
      clinic.patients.length > 0 &&
      clinic.professionals.length > 0 &&
      clinic.specialties.length > 0;

    const preview = canCreate
      ? validateNewManualAppointment(
          clinic,
          {
            patientId: newPatientId,
            professionalId: newProfId,
            specialtyId: newSpecialtyId,
            day: selection.day,
            hour: selection.hour,
          },
          { role: activeRole, managerHasHighImpactDelegation }
        )
      : null;

    const handleCreateManual = (event: FormEvent) => {
      event.preventDefault();
      if (!canCreate) return;
      const res = createManualAppointment(clinic.id, {
        patientId: newPatientId,
        professionalId: newProfId,
        specialtyId: newSpecialtyId,
        day: selection.day,
        hour: selection.hour,
      });
      setFeedback(res);
      onAnnounce(res.message);
      if (res.ok) {
        onClearSelection();
      }
    };

    return (
      <aside
        aria-label="Alocação manual em janela livre"
        className="flex flex-col justify-between rounded-[22px] border border-rule/80 bg-canvas p-5 shadow-subtle"
      >
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-xs font-semibold tracking-[0.04em] text-primary uppercase">
                Alocação manual
              </span>
              <h3 className="mt-1 text-base font-semibold text-ink">
                {DAY_FULL_LABELS[selection.day]}, {formatHourSlot(selection.hour)}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-secondary">
                Valida conflitos e vínculos diretamente, sem acionar o motor de
                otimização (D13).
              </p>
            </div>
            <button
              type="button"
              onClick={onClearSelection}
              aria-label="Fechar alocação manual"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-secondary hover:bg-stone hover:text-ink cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {!canCreate ? (
            <p className="rounded-xl bg-stone/70 p-3.5 text-xs text-secondary">
              Esta clínica ainda não possui pacientes ou profissionais
              cadastrados para alocar sessões.
            </p>
          ) : (
            <form onSubmit={handleCreateManual} className="space-y-3">
              <label className="block space-y-1 text-xs">
                <span className="text-secondary">Paciente</span>
                <select
                  value={newPatientId}
                  onChange={(e) => setNewPatientId(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-control-border bg-surface px-3 text-sm text-ink"
                >
                  {clinic.patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1 text-xs">
                <span className="text-secondary">Especialidade</span>
                <select
                  value={newSpecialtyId}
                  onChange={(e) => {
                    const specId = e.target.value;
                    setNewSpecialtyId(specId);
                    const match = clinic.professionals.find((pr) =>
                      pr.specialtyIds.includes(specId)
                    );
                    if (match) setNewProfId(match.id);
                  }}
                  className="min-h-[42px] w-full rounded-xl border border-control-border bg-surface px-3 text-sm text-ink"
                >
                  {clinic.specialties.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1 text-xs">
                <span className="text-secondary">Profissional</span>
                <select
                  value={newProfId}
                  onChange={(e) => setNewProfId(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-control-border bg-surface px-3 text-sm text-ink"
                >
                  {clinic.professionals.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.roleTitle}
                    </option>
                  ))}
                </select>
              </label>

              {preview && !preview.valid ? (
                <div
                  role="alert"
                  className="rounded-xl border border-error/30 bg-[#FDF3F2] p-3 text-xs text-error"
                >
                  <p className="font-semibold">Conflito detectado:</p>
                  <ul className="mt-1 space-y-1">
                    {preview.violations.map((v) => (
                      <li key={v.code}>• {v.message}</li>
                    ))}
                  </ul>
                </div>
              ) : preview ? (
                <div className="flex items-center gap-2 rounded-xl border border-primary/25 bg-stage-base/60 p-3 text-xs text-ink">
                  <Check className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                  <span>Janela compatível com todas as restrições ativas.</span>
                </div>
              ) : null}

              {feedback ? (
                <p
                  role="status"
                  className={`text-xs font-medium ${
                    feedback.ok ? "text-success" : "text-error"
                  }`}
                >
                  {feedback.message}
                </p>
              ) : null}

              <Button
                type="submit"
                variant="primary"
                size="compact"
                disabled={!preview?.valid}
                className="w-full"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Alocar sessão manualmente
              </Button>
            </form>
          )}
        </div>
      </aside>
    );
  }

  // === CASE 4: Default overview panel (matches landing right-side card) ===
  const firstProposal = pendingProposals[0];
  const firstProposalApt = firstProposal
    ? clinic.appointments.find((a) =>
        firstProposal.targetAppointmentIds.includes(a.id)
      )
    : undefined;

  return (
    <aside
      aria-label="Resumo da semana e propostas em revisão"
      className="flex flex-col justify-between rounded-[22px] border border-rule/80 bg-canvas p-5 shadow-subtle"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold tracking-[0.04em] text-primary uppercase">
            {firstProposal ? "Proposta em destaque" : "Resumo da semana"}
          </span>
          <span className="rounded-full bg-stage-base px-2.5 py-0.5 text-[0.6875rem] font-medium text-primary">
            {clinic.scheduleVersion.version}
          </span>
        </div>

        {firstProposal && firstProposalApt ? (
          <>
            <div>
              <h3 className="text-[0.96875rem] font-semibold text-ink">
                {firstProposal.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-secondary">
                {firstProposal.rationale}
              </p>
            </div>

            <div className="space-y-1.5 rounded-[14px] border border-primary/25 bg-stage-base/65 p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <span>
                  Encaixe sugerido: {DAY_LABELS[firstProposalApt.day]}{" "}
                  {formatHourSlot(firstProposalApt.hour)}
                </span>
              </div>
              <p className="text-[0.75rem] leading-relaxed text-secondary">
                {firstProposal.summary}
              </p>
            </div>

            <Button
              type="button"
              variant="primary"
              size="compact"
              onClick={() => onSelectAppointment(firstProposalApt.id)}
              className="w-full"
            >
              Revisar proposta
            </Button>

            {pendingProposals.length > 1 ? (
              <div className="border-t border-rule/75 pt-3">
                <p className="text-[0.6875rem] font-semibold tracking-[0.04em] text-secondary uppercase">
                  Outras propostas ({pendingProposals.length - 1})
                </p>
                <ul className="mt-2 space-y-1.5">
                  {pendingProposals.slice(1).map((prop) => {
                    const aptId = prop.targetAppointmentIds[0];
                    return (
                      <li key={prop.id}>
                        <button
                          type="button"
                          onClick={() => aptId && onSelectAppointment(aptId)}
                          className="w-full rounded-xl border border-rule bg-surface px-3 py-2 text-left text-xs font-medium text-ink hover:border-primary/40 hover:bg-stage-base/40 cursor-pointer"
                        >
                          {prop.title}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
          </>
        ) : (
          <div className="space-y-2 text-xs leading-relaxed text-secondary">
            <p className="text-sm font-semibold text-ink">
              Nenhuma proposta pendente
            </p>
            <p>
              Clique em qualquer atendimento para editar/mover ou em uma janela
              livre para fazer alocação manual validada.
            </p>
          </div>
        )}
      </div>

      <div className="mt-5 space-y-3 border-t border-rule/75 pt-4 text-xs text-secondary">
        <div className="flex items-center gap-2 text-ink">
          <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
          <span>Vínculos terapêuticos verificados</span>
        </div>
        <Button
          type="button"
          variant="outline"
          size="compact"
          onClick={onStartManualAtDefault}
          disabled={clinic.patients.length === 0}
          className="w-full"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Novo atendimento manual
        </Button>
        {canUndo ? (
          <button
            type="button"
            onClick={() => {
              const res = undoLastMove(clinic.id);
              onAnnounce(res.message);
            }}
            className="flex w-full items-center justify-center gap-1.5 py-1 text-xs font-medium text-secondary hover:text-ink cursor-pointer"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            Desfazer última alteração
          </button>
        ) : null}
      </div>
    </aside>
  );
}
