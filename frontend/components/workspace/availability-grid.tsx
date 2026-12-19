"use client";

import { useEffect, useState } from "react";
import { Check, Eraser, Sun, Sunset } from "lucide-react";
import {
  DAY_LABELS,
  formatHourSlot,
  getClinicHours,
  slotKey,
  type AvailabilitySlot,
  type Clinic,
  type DayOfWeek,
} from "@/lib/workspace/types";

interface AvailabilityGridProps {
  clinic: Pick<Clinic, "operatingDays" | "operatingShifts">;
  value: AvailabilitySlot[];
  onChange: (next: AvailabilitySlot[]) => void;
  label?: string;
}

/**
 * Clickable and click-draggable weekly availability matrix (Jornada §9.3):
 * - Mirrors clinic operating days & shifts dynamically.
 * - "Tempo integral" confirms before overwriting custom partial selections.
 * - Full keyboard button toggling parity.
 */
export function AvailabilityGrid({
  clinic,
  value,
  onChange,
  label = "Grade de disponibilidade semanal",
}: AvailabilityGridProps) {
  const hours = getClinicHours(clinic);
  const selectedSet = new Set(value.map((s) => slotKey(s.day, s.hour)));
  const [dragMode, setDragMode] = useState<"add" | "remove" | null>(null);
  const [confirmFullTime, setConfirmFullTime] = useState(false);

  useEffect(() => {
    if (!dragMode) return;
    const stopDrag = () => setDragMode(null);
    window.addEventListener("pointerup", stopDrag);
    return () => window.removeEventListener("pointerup", stopDrag);
  }, [dragMode]);

  const applySlot = (day: DayOfWeek, hour: number, mode: "add" | "remove") => {
    const key = slotKey(day, hour);
    const exists = selectedSet.has(key);
    if (mode === "add" && !exists) {
      onChange([...value, { day, hour }]);
    } else if (mode === "remove" && exists) {
      onChange(value.filter((s) => !(s.day === day && s.hour === hour)));
    }
  };

  const toggleSlot = (day: DayOfWeek, hour: number) => {
    const key = slotKey(day, hour);
    applySlot(day, hour, selectedSet.has(key) ? "remove" : "add");
  };

  const allClinicSlots: AvailabilitySlot[] = [];
  for (const day of clinic.operatingDays) {
    for (const hour of hours) {
      allClinicSlots.push({ day, hour });
    }
  }

  const isFullTime =
    allClinicSlots.length > 0 && selectedSet.size >= allClinicSlots.length;

  const handleFullTimeClick = () => {
    if (isFullTime) {
      onChange([]);
      setConfirmFullTime(false);
      return;
    }
    if (value.length > 0 && value.length < allClinicSlots.length) {
      setConfirmFullTime(true);
      return;
    }
    onChange(allClinicSlots);
  };

  const applyShiftPreset = (period: "manha" | "tarde") => {
    setConfirmFullTime(false);
    const targetHours =
      period === "manha"
        ? hours.filter((h) => h < 12)
        : hours.filter((h) => h >= 13);
    const next: AvailabilitySlot[] = [];
    for (const day of clinic.operatingDays) {
      for (const hour of targetHours) {
        next.push({ day, hour });
      }
    }
    onChange(next);
  };

  return (
    <div className="space-y-3" aria-label={label}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="tabular-nums text-xs text-secondary">
          <strong className="font-semibold text-ink">{value.length} h</strong>{" "}
          disponíveis selecionadas de {allClinicSlots.length} h de funcionamento
        </p>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleFullTimeClick}
            aria-pressed={isFullTime}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer ${
              isFullTime
                ? "border-primary bg-primary text-canvas"
                : "border-rule bg-surface text-ink hover:bg-stone"
            }`}
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Tempo integral
          </button>
          <button
            type="button"
            onClick={() => applyShiftPreset("manha")}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-rule bg-surface px-3 text-xs font-medium text-ink hover:bg-stone cursor-pointer"
          >
            <Sun className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
            Manhãs
          </button>
          <button
            type="button"
            onClick={() => applyShiftPreset("tarde")}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-rule bg-surface px-3 text-xs font-medium text-ink hover:bg-stone cursor-pointer"
          >
            <Sunset className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
            Tardes
          </button>
          <button
            type="button"
            onClick={() => {
              setConfirmFullTime(false);
              onChange([]);
            }}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-rule bg-surface px-3 text-xs font-medium text-secondary hover:bg-stone hover:text-ink cursor-pointer"
          >
            <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
            Limpar semana
          </button>
        </div>
      </div>

      {confirmFullTime ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-stage-base/70 px-4 py-3 text-xs text-ink"
        >
          <span>
            <strong>Tempo integral</strong> marcará todas as{" "}
            {allClinicSlots.length} janelas da clínica, substituindo os{" "}
            {value.length} horários personalizados atuais.
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                onChange(allClinicSlots);
                setConfirmFullTime(false);
              }}
              className="rounded-xl bg-primary px-3 py-1.5 font-semibold text-canvas hover:bg-primary-hover cursor-pointer"
            >
              Confirmar
            </button>
            <button
              type="button"
              onClick={() => setConfirmFullTime(false)}
              className="rounded-xl border border-rule bg-surface px-3 py-1.5 font-medium text-ink hover:bg-stone cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-rule/80 bg-surface p-3 select-none">
        <div
          className="min-w-[460px] space-y-1.5"
          role="grid"
          aria-label={label}
        >
          <div
            className="grid gap-1.5 pb-1"
            style={{
              gridTemplateColumns: `74px repeat(${clinic.operatingDays.length}, minmax(0, 1fr))`,
            }}
          >
            <span className="text-[0.6875rem] font-semibold tracking-[0.04em] text-secondary uppercase">
              Horário
            </span>
            {clinic.operatingDays.map((day) => (
              <span
                key={day}
                className="rounded-lg bg-stone/80 py-1 text-center text-xs font-semibold text-ink"
              >
                {DAY_LABELS[day]}
              </span>
            ))}
          </div>

          {hours.map((hour) => (
            <div
              key={hour}
              role="row"
              className="grid gap-1.5"
              style={{
                gridTemplateColumns: `74px repeat(${clinic.operatingDays.length}, minmax(0, 1fr))`,
              }}
            >
              <span className="tabular-nums flex items-center text-xs font-medium text-secondary">
                {formatHourSlot(hour)}
              </span>
              {clinic.operatingDays.map((day) => {
                const active = selectedSet.has(slotKey(day, hour));
                return (
                  <button
                    key={slotKey(day, hour)}
                    type="button"
                    aria-pressed={active}
                    aria-label={`${DAY_LABELS[day]} ${formatHourSlot(hour)} — ${active ? "disponível" : "indisponível"}`}
                    onPointerDown={(event) => {
                      event.preventDefault();
                      const mode = active ? "remove" : "add";
                      setDragMode(mode);
                      applySlot(day, hour, mode);
                    }}
                    onPointerEnter={() => {
                      if (dragMode) applySlot(day, hour, dragMode);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        toggleSlot(day, hour);
                      }
                    }}
                    className={`flex min-h-[36px] items-center justify-center rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? "border-primary bg-stage-base text-primary"
                        : "border-rule/75 bg-canvas text-secondary/70 hover:border-control-border"
                    }`}
                  >
                    {active ? "Livre" : "—"}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <p className="text-[0.75rem] text-secondary">
        Clique ou arraste sobre as células para marcar/desmarcar janelas. Você
        também pode navegar por teclado com Tab e alternar com Espaço/Enter.
      </p>
    </div>
  );
}
