"use client";

import { AlertTriangle, Link2, Lock, Sparkles } from "lucide-react";
import type {
  Appointment,
  SpecialtyTint,
} from "@/lib/workspace/types";

export function specialtyTintClasses(tint?: SpecialtyTint): string {
  switch (tint) {
    case "honeydew":
      return "bg-honeydew border-[#D6E3AF] text-ink";
    case "soft-blue":
      return "bg-soft-blue/75 border-[#9EC8F8] text-ink";
    case "lavender":
      return "bg-lavender/55 border-[#BCA3F7] text-ink";
    case "apricot":
      return "bg-apricot border-[#E8C59B] text-ink";
    case "sage":
      return "bg-sage border-[#A7D8C5] text-ink";
    default:
      return "bg-stone border-rule text-ink";
  }
}

interface ScheduleSlotCardProps {
  appointment: Appointment;
  specialtyName: string;
  specialtyTint?: SpecialtyTint;
  patientName: string;
  professionalName: string;
  hasCareLink: boolean;
  selected: boolean;
  compact?: boolean;
  onSelect: () => void;
  onDragStart?: (appointmentId: string) => void;
  onDragEnd?: () => void;
}

/**
 * Appointment card faithfully scaled from the approved landing HeroScheduleStage.
 * Supports scheduled, proposal, conflict (never color-only), and selected states.
 */
export function ScheduleSlotCard({
  appointment,
  specialtyName,
  specialtyTint,
  patientName,
  professionalName,
  hasCareLink,
  selected,
  compact = false,
  onSelect,
  onDragStart,
  onDragEnd,
}: ScheduleSlotCardProps) {
  const isProposal = appointment.kind === "proposal";
  const isConflict = appointment.status === "conflict";
  const canDrag =
    Boolean(onDragStart) && !isProposal && !appointment.fixed;

  const baseRing = selected
    ? "ring-2 ring-primary ring-offset-2 ring-offset-surface"
    : "hover:brightness-[0.985]";

  let surfaceClass = specialtyTintClasses(specialtyTint);
  if (isConflict) {
    surfaceClass = "bg-[#FDF2F0] border-2 border-error text-ink";
  } else if (isProposal) {
    surfaceClass =
      "bg-stage-base border-2 border-dashed border-primary text-ink shadow-subtle";
  }

  return (
    <button
      type="button"
      draggable={canDrag}
      onDragStart={(event) => {
        if (!canDrag || !onDragStart) return;
        event.dataTransfer.setData("text/plain", appointment.id);
        event.dataTransfer.effectAllowed = "move";
        onDragStart(appointment.id);
      }}
      onDragEnd={() => onDragEnd?.()}
      onClick={onSelect}
      aria-pressed={selected}
      className={`flex w-full flex-col justify-between rounded-[10px] border text-left transition-shadow cursor-pointer ${
        compact ? "min-h-[58px] p-2" : "min-h-[78px] p-2.5"
      } ${surfaceClass} ${baseRing} ${canDrag ? "active:opacity-75" : ""}`}
    >
      <div className="flex w-full items-start justify-between gap-1">
        {isConflict ? (
          <span className="inline-flex items-center gap-1 text-[0.6875rem] font-semibold text-error">
            <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>Conflito · {specialtyName}</span>
          </span>
        ) : isProposal ? (
          <span className="inline-flex items-center gap-1 text-[0.6875rem] font-semibold text-primary">
            <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>Proposta de encaixe</span>
          </span>
        ) : (
          <span className="text-[0.6875rem] font-semibold leading-tight text-ink">
            {specialtyName}
          </span>
        )}

        <span className="flex shrink-0 items-center gap-1">
          {appointment.fixed ? (
            <Lock
              className="h-3 w-3 text-secondary"
              aria-label="Sessão fixa"
            />
          ) : null}
          {hasCareLink ? (
            <Link2
              className="h-3 w-3 text-primary"
              aria-label="Vínculo terapêutico preservado"
            />
          ) : null}
        </span>
      </div>

      <div className="mt-1.5 min-w-0">
        <p className="truncate text-xs font-semibold text-ink">{patientName}</p>
        <p className="truncate text-[0.6875rem] text-secondary">
          {isProposal ? `${specialtyName} · ` : ""}
          {professionalName}
        </p>
      </div>
    </button>
  );
}

interface AvailableSlotButtonProps {
  label?: string;
  secondary?: string;
  selected: boolean;
  isDropTarget?: boolean;
  onClick: () => void;
}

export function AvailableSlotButton({
  label = "Horário disponível",
  secondary = "Janela livre · 1h",
  selected,
  isDropTarget = false,
  onClick,
}: AvailableSlotButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`flex h-full min-h-[78px] w-full flex-col justify-between rounded-[10px] border border-dashed p-2.5 text-left transition-colors cursor-pointer ${
        isDropTarget
          ? "schedule-drop-target"
          : selected
            ? "border-primary bg-stage-base/60 ring-2 ring-primary ring-offset-2 ring-offset-surface"
            : "border-control-border/60 bg-canvas/85 hover:border-primary hover:bg-stage-base/40"
      }`}
    >
      <span className="text-[0.6875rem] font-semibold tracking-[0.01em] text-primary">
        {label}
      </span>
      <span className="text-[0.6875rem] text-secondary">{secondary}</span>
    </button>
  );
}
