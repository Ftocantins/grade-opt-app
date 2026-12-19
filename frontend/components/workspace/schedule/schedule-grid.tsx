"use client";

import { useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import {
  AlertTriangle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Info,
} from "lucide-react";
import {
  DAY_LABELS,
  formatHourSlot,
  type Appointment,
  type Clinic,
  type DayOfWeek,
  type ScheduleViewMode,
  type SpecialtyTint,
} from "@/lib/workspace/types";
import {
  AvailableSlotButton,
  ScheduleSlotCard,
} from "./schedule-slot-card";
import type { ScheduleSelection } from "./schedule-side-panel";

const VIEW_TABS: Array<{ key: ScheduleViewMode; label: string }> = [
  { key: "clinica", label: "Clínica" },
  { key: "profissional", label: "Profissional" },
  { key: "paciente", label: "Paciente" },
  { key: "especialidade", label: "Especialidade" },
];

const LEGEND_SWATCH: Record<SpecialtyTint, string> = {
  honeydew: "border-[#D6E3AF] bg-honeydew",
  "soft-blue": "border-[#9EC8F8] bg-soft-blue/80",
  lavender: "border-[#BCA3F7] bg-lavender/65",
  apricot: "border-[#E8C59B] bg-apricot",
  sage: "border-[#A7D8C5] bg-sage",
};

function formatWeekRange(weekOffset: number): string {
  const base = new Date(2026, 11, 21); // Mon Dec 21, 2026 (synthetic demo week)
  base.setDate(base.getDate() + weekOffset * 7);
  const end = new Date(base);
  end.setDate(end.getDate() + 4);
  const fmt = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
  });
  return `${fmt.format(base)} – ${fmt.format(end)}`;
}

interface ScheduleGridProps {
  clinic: Clinic;
  viewMode: ScheduleViewMode;
  selectedEntityId: string;
  selection: ScheduleSelection;
  onChangeView: (view: ScheduleViewMode) => void;
  onChangeEntity: (entityId: string) => void;
  onSelectAppointment: (appointmentId: string) => void;
  onSelectSlot: (day: DayOfWeek, hour: number) => void;
  onDropMove: (appointmentId: string, day: DayOfWeek, hour: number) => void;
  dropError: string | null;
  onDismissDropError: () => void;
  sidePanel: React.ReactNode;
}

export function ScheduleGrid({
  clinic,
  viewMode,
  selectedEntityId,
  selection,
  onChangeView,
  onChangeEntity,
  onSelectAppointment,
  onSelectSlot,
  onDropMove,
  dropError,
  onDismissDropError,
  sidePanel,
}: ScheduleGridProps) {
  const baseId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [weekOffset, setWeekOffset] = useState(0);
  const [specialtyFilter, setSpecialtyFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "scheduled" | "proposal" | "conflict"
  >("all");
  const [showOpenSlots, setShowOpenSlots] = useState(true);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverCell, setDragOverCell] = useState<string | null>(null);
  const [mobileDay, setMobileDay] = useState<DayOfWeek>(
    clinic.operatingDays[0] ?? 0
  );

  // Filter appointments by view perspective and toolbar filters
  const visibleAppointments = clinic.appointments.filter((apt) => {
    if (viewMode === "profissional" && selectedEntityId) {
      if (apt.professionalId !== selectedEntityId) return false;
    } else if (viewMode === "paciente" && selectedEntityId) {
      if (apt.patientId !== selectedEntityId) return false;
    } else if (viewMode === "especialidade" && selectedEntityId) {
      if (apt.specialtyId !== selectedEntityId) return false;
    }

    if (specialtyFilter !== "all" && apt.specialtyId !== specialtyFilter) {
      return false;
    }
    if (statusFilter === "scheduled" && apt.kind !== "scheduled") return false;
    if (statusFilter === "proposal" && apt.kind !== "proposal") return false;
    if (statusFilter === "conflict" && apt.status !== "conflict") return false;

    return true;
  });

  const pendingProposalsCount = clinic.proposals.filter(
    (p) => p.status === "pending" || p.status === "awaiting_manager"
  ).length;
  const conflictCount = clinic.appointments.filter(
    (a) => a.kind === "scheduled" && a.status === "conflict"
  ).length;

  const getDynamicHeading = (): { title: string; subtitle: string } => {
    if (viewMode === "profissional") {
      const prof = clinic.professionals.find((p) => p.id === selectedEntityId);
      return {
        title: `Agenda por profissional · ${prof?.name ?? "Selecione"}`,
        subtitle: prof
          ? `${prof.roleTitle} · ${prof.contractedHoursPerWeek} h/sem contratadas`
          : "Nenhum profissional selecionado",
      };
    }
    if (viewMode === "paciente") {
      const pac = clinic.patients.find((p) => p.id === selectedEntityId);
      const reqHours =
        pac?.requirements.reduce((s, r) => s + r.hoursPerWeek, 0) ?? 0;
      return {
        title: `Agenda por paciente · ${pac?.name ?? "Selecione"}`,
        subtitle: pac
          ? `Demanda semanal: ${reqHours} h/semana · vínculos verificados`
          : "Nenhum paciente selecionado",
      };
    }
    if (viewMode === "especialidade") {
      const spec = clinic.specialties.find((s) => s.id === selectedEntityId);
      return {
        title: `Agenda por especialidade · ${spec?.name ?? "Selecione"}`,
        subtitle: "Capacidade e sessões semanais filtradas por área",
      };
    }
    return {
      title: `Agenda da clínica · ${clinic.name.split("—")[0]?.trim()}`,
      subtitle: `Semana demonstrativa (${formatWeekRange(weekOffset)}) · visão consolidada`,
    };
  };

  const heading = getDynamicHeading();

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    let nextIdx: number | null = null;
    if (event.key === "ArrowRight") nextIdx = (index + 1) % VIEW_TABS.length;
    else if (event.key === "ArrowLeft")
      nextIdx = (index - 1 + VIEW_TABS.length) % VIEW_TABS.length;
    else if (event.key === "Home") nextIdx = 0;
    else if (event.key === "End") nextIdx = VIEW_TABS.length - 1;

    if (nextIdx !== null) {
      event.preventDefault();
      const target = VIEW_TABS[nextIdx];
      if (target) {
        onChangeView(target.key);
        tabRefs.current[nextIdx]?.focus();
      }
    }
  };

  const resolveSlotMeta = (apt: Appointment) => {
    const spec = clinic.specialties.find((s) => s.id === apt.specialtyId);
    const pat = clinic.patients.find((p) => p.id === apt.patientId);
    const prof = clinic.professionals.find((p) => p.id === apt.professionalId);
    const hasCareLink = clinic.careLinks.some(
      (l) =>
        l.mandatory &&
        l.patientId === apt.patientId &&
        l.specialtyId === apt.specialtyId
    );
    return {
      specialtyName: spec?.name ?? "Terapia",
      specialtyTint: spec?.tint,
      patientName: pat?.name ?? "Paciente",
      professionalName: prof?.name ?? "Profissional",
      hasCareLink,
    };
  };

  const isSelectedSlot = (day: DayOfWeek, hour: number) =>
    selection.type === "slot" &&
    selection.day === day &&
    selection.hour === hour;

  const isEntityAvailable = (day: DayOfWeek, hour: number): boolean => {
    if (viewMode === "profissional" && selectedEntityId) {
      const prof = clinic.professionals.find((p) => p.id === selectedEntityId);
      return Boolean(
        prof?.availability.some((s) => s.day === day && s.hour === hour)
      );
    }
    if (viewMode === "paciente" && selectedEntityId) {
      const pac = clinic.patients.find((p) => p.id === selectedEntityId);
      return Boolean(
        pac?.availability.some((s) => s.day === day && s.hour === hour)
      );
    }
    return true;
  };

  const colCount = clinic.operatingDays.length;

  return (
    <div className="space-y-4">
      {/* Main white stage echoing the approved landing HeroScheduleStage */}
      <div className="product-atmosphere-soft rounded-[28px] p-3 sm:rounded-[36px] sm:p-5">
        <div className="rounded-[24px] border border-surface/90 bg-surface p-4 shadow-floating sm:p-6">
          {/* Top header bar */}
          <div className="flex flex-col justify-between gap-4 border-b border-rule/75 pb-4 xl:flex-row xl:items-center">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-stage-base text-primary">
                <Calendar className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-[1.0625rem] font-semibold text-ink sm:text-lg">
                    {heading.title}
                  </h1>
                  <span className="rounded-full bg-stage-base px-2.5 py-0.5 text-[0.6875rem] font-semibold text-primary">
                    {clinic.scheduleVersion.version} vigente
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-secondary">
                  {heading.subtitle}
                </p>
              </div>
            </div>

            {/* WAI-ARIA perspective tablist */}
            <div
              role="tablist"
              aria-label="Perspectivas da agenda"
              className="flex gap-1 overflow-x-auto rounded-full bg-stone/75 p-1"
            >
              {VIEW_TABS.map((tab, index) => {
                const isSelected = viewMode === tab.key;
                return (
                  <button
                    key={tab.key}
                    ref={(el) => {
                      tabRefs.current[index] = el;
                    }}
                    id={`${baseId}-tab-${tab.key}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => onChangeView(tab.key)}
                    onKeyDown={(event) => handleTabKeyDown(event, index)}
                    className={`min-h-[36px] shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-surface text-ink shadow-subtle"
                        : "text-secondary hover:text-ink"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Week stepper + Entity selector + Filters */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {/* Week stepper */}
              <div className="inline-flex items-center rounded-xl border border-rule bg-canvas p-0.5">
                <button
                  type="button"
                  onClick={() => setWeekOffset((w) => w - 1)}
                  aria-label="Semana anterior"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink hover:bg-stone cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setWeekOffset(0)}
                  className="px-2.5 text-xs font-medium text-ink hover:text-primary cursor-pointer"
                >
                  {weekOffset === 0 ? "Semana atual" : formatWeekRange(weekOffset)}
                </button>
                <button
                  type="button"
                  onClick={() => setWeekOffset((w) => w + 1)}
                  aria-label="Próxima semana"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink hover:bg-stone cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Context selector for Profissional / Paciente / Especialidade */}
              {viewMode === "profissional" && clinic.professionals.length > 0 ? (
                <select
                  aria-label="Selecionar profissional"
                  value={selectedEntityId}
                  onChange={(e) => onChangeEntity(e.target.value)}
                  className="min-h-[36px] rounded-xl border border-control-border/70 bg-canvas px-3 text-xs font-medium text-ink"
                >
                  {clinic.professionals.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.roleTitle})
                    </option>
                  ))}
                </select>
              ) : null}

              {viewMode === "paciente" && clinic.patients.length > 0 ? (
                <select
                  aria-label="Selecionar paciente"
                  value={selectedEntityId}
                  onChange={(e) => onChangeEntity(e.target.value)}
                  className="min-h-[36px] rounded-xl border border-control-border/70 bg-canvas px-3 text-xs font-medium text-ink"
                >
                  {clinic.patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              ) : null}

              {viewMode === "especialidade" && clinic.specialties.length > 0 ? (
                <select
                  aria-label="Selecionar especialidade"
                  value={selectedEntityId}
                  onChange={(e) => onChangeEntity(e.target.value)}
                  className="min-h-[36px] rounded-xl border border-control-border/70 bg-canvas px-3 text-xs font-medium text-ink"
                >
                  {clinic.specialties.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {viewMode !== "especialidade" ? (
                <select
                  aria-label="Filtrar por especialidade"
                  value={specialtyFilter}
                  onChange={(e) => setSpecialtyFilter(e.target.value)}
                  className="min-h-[36px] rounded-xl border border-rule bg-canvas px-2.5 text-xs text-ink"
                >
                  <option value="all">Todas especialidades</option>
                  {clinic.specialties.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              ) : null}

              <select
                aria-label="Filtrar por status"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(
                    e.target.value as "all" | "scheduled" | "proposal" | "conflict"
                  )
                }
                className="min-h-[36px] rounded-xl border border-rule bg-canvas px-2.5 text-xs text-ink"
              >
                <option value="all">Todos status</option>
                <option value="scheduled">Agendados</option>
                <option value="proposal">Propostas</option>
                <option value="conflict">Conflitos</option>
              </select>

              <label className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-rule bg-canvas px-2.5 text-xs text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={showOpenSlots}
                  onChange={(e) => setShowOpenSlots(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#155d49]"
                />
                <span>Horários livres</span>
              </label>
            </div>
          </div>

          {/* Version & Proposal preservation banner */}
          {pendingProposalsCount > 0 || conflictCount > 0 ? (
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-primary/20 bg-stage-base/45 px-4 py-2.5 text-xs text-ink">
              <span className="inline-flex items-center gap-1.5">
                <Info className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>
                  <strong className="font-semibold">
                    {pendingProposalsCount} proposta(s) em revisão
                  </strong>{" "}
                  — a agenda vigente ({clinic.scheduleVersion.version}) permanece
                  preservada até confirmação.
                </span>
              </span>
              {conflictCount > 0 ? (
                <span className="inline-flex items-center gap-1 font-semibold text-error">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  {conflictCount} conflito(s) sinalizado(s)
                </span>
              ) : null}
            </div>
          ) : null}

          {/* Drag-and-drop rejection banner */}
          {dropError ? (
            <div
              role="alert"
              className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-error/30 bg-[#FDF3F2] px-4 py-2.5 text-xs font-medium text-error"
            >
              <span className="inline-flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {dropError}
              </span>
              <button
                type="button"
                onClick={onDismissDropError}
                className="underline underline-offset-2 cursor-pointer"
              >
                Fechar
              </button>
            </div>
          ) : null}

          {/* Main grid + contextual right-hand panel */}
          <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_310px]">
            <div>
              {/* Desktop / Tablet Matrix */}
              <div className="hidden overflow-x-auto md:block">
                <div className="min-w-[600px] space-y-5">
                  {/* Column Headers */}
                  <div
                    className="grid gap-2"
                    style={{
                      gridTemplateColumns: `72px repeat(${colCount}, minmax(0, 1fr))`,
                    }}
                  >
                    <div className="flex items-center text-[0.6875rem] font-semibold tracking-[0.04em] text-secondary uppercase">
                      Horário
                    </div>
                    {clinic.operatingDays.map((day) => (
                      <div
                        key={day}
                        className="rounded-lg bg-stone/85 px-2 py-1.5 text-center text-xs font-semibold text-ink"
                      >
                        {DAY_LABELS[day]}
                      </div>
                    ))}
                  </div>

                  {/* Dynamic shift rows */}
                  {clinic.operatingShifts.map((shift, shiftIdx) => {
                    const shiftHours: number[] = [];
                    for (let h = shift.startHour; h < shift.endHour; h += 1) {
                      shiftHours.push(h);
                    }
                    return (
                      <div key={shift.id} className="space-y-2">
                        {shiftIdx > 0 ? (
                          <div className="flex items-center gap-3 py-1">
                            <span className="h-px flex-1 bg-rule/80" />
                            <span className="text-[0.6875rem] font-medium tracking-[0.04em] text-secondary uppercase">
                              Intervalo · Turno da {shift.label}
                            </span>
                            <span className="h-px flex-1 bg-rule/80" />
                          </div>
                        ) : null}

                        {shiftHours.map((hour) => (
                          <div
                            key={hour}
                            className="grid gap-2"
                            style={{
                              gridTemplateColumns: `72px repeat(${colCount}, minmax(0, 1fr))`,
                            }}
                          >
                            <div className="tabular-nums flex items-start pt-2 text-xs font-medium text-secondary">
                              {formatHourSlot(hour)}
                            </div>

                            {clinic.operatingDays.map((day) => {
                              const cellId = `${day}:${hour}`;
                              const cellApts = visibleAppointments.filter(
                                (a) => a.day === day && a.hour === hour
                              );
                              const availableForEntity = isEntityAvailable(
                                day,
                                hour
                              );
                              const isOver = dragOverCell === cellId;

                              return (
                                <div
                                  key={cellId}
                                  onDragOver={(event) => {
                                    if (!draggingId) return;
                                    event.preventDefault();
                                    event.dataTransfer.dropEffect = "move";
                                    if (dragOverCell !== cellId) {
                                      setDragOverCell(cellId);
                                    }
                                  }}
                                  onDragLeave={() => {
                                    if (dragOverCell === cellId) {
                                      setDragOverCell(null);
                                    }
                                  }}
                                  onDrop={(event) => {
                                    event.preventDefault();
                                    const id =
                                      event.dataTransfer.getData("text/plain") ||
                                      draggingId;
                                    setDragOverCell(null);
                                    setDraggingId(null);
                                    if (id) onDropMove(id, day, hour);
                                  }}
                                  className={`min-h-[78px] min-w-0 rounded-[10px] ${
                                    isOver && cellApts.length > 0
                                      ? "schedule-drop-target p-0.5"
                                      : ""
                                  }`}
                                >
                                  {cellApts.length > 0 ? (
                                    <div className="space-y-1.5">
                                      {cellApts.map((apt) => {
                                        const meta = resolveSlotMeta(apt);
                                        return (
                                          <ScheduleSlotCard
                                            key={apt.id}
                                            appointment={apt}
                                            specialtyName={meta.specialtyName}
                                            specialtyTint={meta.specialtyTint}
                                            patientName={meta.patientName}
                                            professionalName={
                                              meta.professionalName
                                            }
                                            hasCareLink={meta.hasCareLink}
                                            compact={cellApts.length > 1}
                                            selected={
                                              selection.type === "appointment" &&
                                              selection.appointmentId === apt.id
                                            }
                                            onSelect={() =>
                                              onSelectAppointment(apt.id)
                                            }
                                            onDragStart={(id) =>
                                              setDraggingId(id)
                                            }
                                            onDragEnd={() => {
                                              setDraggingId(null);
                                              setDragOverCell(null);
                                            }}
                                          />
                                        );
                                      })}
                                    </div>
                                  ) : showOpenSlots && availableForEntity ? (
                                    <AvailableSlotButton
                                      label={
                                        clinic.patients.length === 0
                                          ? "Janela livre"
                                          : "Horário disponível"
                                      }
                                      secondary={
                                        clinic.patients.length === 0
                                          ? "Sem cadastros"
                                          : "Clique para alocar"
                                      }
                                      selected={isSelectedSlot(day, hour)}
                                      isDropTarget={isOver}
                                      onClick={() => onSelectSlot(day, hour)}
                                    />
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => onSelectSlot(day, hour)}
                                      aria-label={`Janela ${DAY_LABELS[day]} ${formatHourSlot(hour)}`}
                                      className={`h-full min-h-[78px] w-full rounded-[10px] border ${
                                        isOver
                                          ? "schedule-drop-target"
                                          : "border-rule/45 bg-canvas/55 hover:border-rule"
                                      }`}
                                    />
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Mobile Day / List View (< 768px) */}
              <div className="space-y-4 md:hidden">
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {clinic.operatingDays.map((day) => {
                    const active = mobileDay === day;
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => setMobileDay(day)}
                        aria-pressed={active}
                        className={`min-h-[40px] shrink-0 rounded-full border px-4 text-xs font-semibold ${
                          active
                            ? "border-primary bg-primary text-canvas"
                            : "border-rule bg-canvas text-ink"
                        }`}
                      >
                        {DAY_LABELS[day]}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2.5">
                  {clinic.operatingShifts.flatMap((shift) => {
                    const list: number[] = [];
                    for (let h = shift.startHour; h < shift.endHour; h += 1) {
                      list.push(h);
                    }
                    return list.map((hour) => {
                      const apts = visibleAppointments.filter(
                        (a) => a.day === mobileDay && a.hour === hour
                      );
                      return (
                        <div
                          key={`${mobileDay}-${hour}`}
                          className="rounded-2xl border border-rule/70 bg-canvas p-3"
                        >
                          <p className="tabular-nums mb-2 text-xs font-semibold text-secondary">
                            {formatHourSlot(hour)}
                          </p>
                          {apts.length > 0 ? (
                            <div className="space-y-2">
                              {apts.map((apt) => {
                                const meta = resolveSlotMeta(apt);
                                return (
                                  <ScheduleSlotCard
                                    key={apt.id}
                                    appointment={apt}
                                    specialtyName={meta.specialtyName}
                                    specialtyTint={meta.specialtyTint}
                                    patientName={meta.patientName}
                                    professionalName={meta.professionalName}
                                    hasCareLink={meta.hasCareLink}
                                    selected={
                                      selection.type === "appointment" &&
                                      selection.appointmentId === apt.id
                                    }
                                    onSelect={() => onSelectAppointment(apt.id)}
                                  />
                                );
                              })}
                            </div>
                          ) : (
                            <AvailableSlotButton
                              label="Horário disponível"
                              secondary="Toque para alocar manualmente"
                              selected={isSelectedSlot(mobileDay, hour)}
                              onClick={() => onSelectSlot(mobileDay, hour)}
                            />
                          )}
                        </div>
                      );
                    });
                  })}
                </div>
              </div>
            </div>

            {/* Right-hand contextual panel */}
            {sidePanel}
          </div>

          {/* Bottom legend matching approved landing screenshot */}
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-rule/70 pt-4 text-xs text-secondary">
            {clinic.specialties.map((spec) => (
              <span key={spec.id} className="inline-flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`h-3 w-3 rounded-[4px] border ${LEGEND_SWATCH[spec.tint]}`}
                />
                {spec.name}
              </span>
            ))}
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-3 w-3 rounded-[4px] border-2 border-dashed border-primary bg-stage-base"
              />
              Proposta de encaixe
            </span>
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-3 w-3 rounded-[4px] border-2 border-error bg-[#FDF2F0]"
              />
              Conflito
            </span>
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-secondary">
        Protótipo interativo com dados sintéticos. Arraste atendimentos para
        mover horários ou selecione qualquer célula para editar pelo painel
        lateral.
      </p>
    </div>
  );
}
