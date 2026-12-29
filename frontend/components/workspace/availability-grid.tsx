"use client";

import { useRef, useState } from "react";
import { Check, Eraser, Sun, Sunset } from "lucide-react";
import {
  DAY_LABELS, DAY_FULL_LABELS,
  getClinicHours,
  slotKey,
  type AvailabilitySlot,
  type Clinic,
  type DayOfWeek,
} from "@/lib/workspace/types";

import { clock, hours as operatingHours, intervals, slotsFor, week, type Interval } from "@/lib/workspace/operating-hours";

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
  const [confirmFullTime, setConfirmFullTime] = useState(false);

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

      <HourMatrix days={clinic.operatingDays} hours={hours} value={value} onChange={onChange} label={label} />
      <p className="text-[0.75rem] text-secondary">
        Clique ou arraste sobre as células para marcar/desmarcar janelas. Você
        também pode navegar por teclado com Tab e alternar com Espaço/Enter.
      </p>
    </div>
  );
}

type MatrixProps = Omit<AvailabilityGridProps, "clinic"> & { days: DayOfWeek[]; hours: number[] };

function HourMatrix({ days, hours, value, onChange, label }: MatrixProps) {
  const selected = new Map(value.map(slot => [slotKey(slot.day, slot.hour), slot]));
  const drag = useRef<{
    id: number;
    adding: boolean;
    slots: typeof selected;
    row: number;
    col: number;
  } | null>(null);

  function paint(row: number, col: number) {
    const stroke = drag.current;
    if (!stroke) return;
    // Fill cells crossed between sparse pointer events on fast swipes.
    const distance = Math.max(1, Math.abs(row - stroke.row), Math.abs(col - stroke.col));
    const size = stroke.slots.size;
    for (let i = 1; i <= distance; i++) {
      const day = days[Math.round(stroke.col + (col - stroke.col) * i / distance)]!;
      const hour = hours[Math.round(stroke.row + (row - stroke.row) * i / distance)]!;
      const key = slotKey(day, hour);
      if (stroke.adding) stroke.slots.set(key, { day, hour });
      else stroke.slots.delete(key);
    }
    stroke.row = row;
    stroke.col = col;
    if (size !== stroke.slots.size) onChange([...stroke.slots.values()]);
  }

  return (
    <table aria-label={label} className="w-full table-fixed border-separate border-spacing-0.5 text-center text-xs select-none">
      <thead>
        <tr>
          <th className="w-10 sm:w-24" scope="col">Hora</th>
          {days.map(day => <th key={day} scope="col" className="py-2">{DAY_LABELS[day]}</th>)}
        </tr>
      </thead>
      <tbody>
        {hours.map((hour, row) => (
          <tr key={hour}>
            <th scope="row" className="font-medium text-secondary tabular-nums">
              {clock(hour)}<span className="hidden sm:inline">–{clock(hour + 1)}</span>
            </th>
            {days.map((day, col) => {
              const active = selected.has(slotKey(day, hour));
              return (
                <td key={day}>
                  <button type="button" aria-pressed={active} data-row={row} data-col={col}
                    aria-label={DAY_FULL_LABELS[day] + " " + clock(hour) + "–" + clock(hour + 1)}
                    className="flex min-h-10 w-full touch-none items-center justify-center rounded-lg border border-rule bg-canvas text-secondary hover:border-primary focus-visible:outline-2 focus-visible:outline-primary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-canvas"
                    onPointerDown={event => {
                      if (event.button !== 0 || !event.isPrimary) return;
                      event.currentTarget.setPointerCapture(event.pointerId);
                      drag.current = { id: event.pointerId, adding: !active, slots: new Map(selected), row, col };
                      paint(row, col);
                    }}
                    onPointerMove={event => {
                      if (drag.current?.id !== event.pointerId) return;
                      const hit = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-row][data-col]");
                      if (hit && event.currentTarget.closest("table")?.contains(hit)) {
                        paint(Number(hit.dataset.row), Number(hit.dataset.col));
                      }
                    }}
                    onLostPointerCapture={() => { drag.current = null; }}
                    onClick={event => {
                      // Native keyboard and assistive clicks have no preceding pointer stroke.
                      if (event.detail !== 0) return;
                      onChange(active ? value.filter(slot => slot.day !== day || slot.hour !== hour)
                        : [...value, { day, hour }]);
                    }}>
                    {active ? <Check size={16} aria-hidden="true" /> : "–"}
                  </button>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

interface OperatingHoursProps {
  value: Interval[];
  targets: DayOfWeek[];
  onTargets: (days: DayOfWeek[]) => void;
  onChange: (rows: Interval[]) => void;
}

export function OperatingHoursGrid({ value, targets, onTargets, onChange }: OperatingHoursProps) {
  const selected = slotsFor(value);
  const chip = "min-h-10 rounded-xl border border-rule px-3 text-sm font-medium hover:border-primary aria-pressed:bg-stage-base aria-pressed:border-primary aria-pressed:text-primary disabled:opacity-50";
  const presets = [
    { label: "Manhã", start: 8, end: 12 },
    { label: "Tarde", start: 13, end: 18 },
    { label: "Dia inteiro", start: 7, end: 20 },
  ];
  return (
    <div className="space-y-4">
      <fieldset className="min-w-0 space-y-2">
        <legend className="mb-2 text-sm font-medium">Dias para aplicar os atalhos</legend>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={chip} onClick={() => onTargets(week.slice(0, 5))}>Seg–Sex</button>
          <button type="button" className={chip} onClick={() => onTargets(week)}>Seg–Dom</button>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {week.map(day => (
            <button type="button" key={day} aria-label={DAY_FULL_LABELS[day]} aria-pressed={targets.includes(day)}
              className="min-h-10 rounded-lg border border-rule text-xs font-medium aria-pressed:border-primary aria-pressed:bg-stage-base aria-pressed:text-primary"
              onClick={() => onTargets(week.filter(d => d === day ? !targets.includes(d) : targets.includes(d)))}>
              {DAY_LABELS[day]}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-2">
        {presets.map(({ label, start, end }) => (
          <button type="button" key={label} className={chip} disabled={!targets.length}
            onClick={() => onChange(intervals([...selected, ...targets.flatMap(day =>
              operatingHours.filter(hour => hour >= start && hour < end).map(hour => ({ day, hour }))
            )]))}>
            {label} <span className="block text-xs text-secondary">{clock(start)}–{clock(end)}</span>
          </button>
        ))}
        <button type="button" className={chip} disabled={!selected.length} onClick={() => onChange([])}>Limpar</button>
      </div>
      <p className="text-sm text-secondary">Toque ou arraste para marcar ou desmarcar horários de uma hora. Use Tab e Espaço ou Enter no teclado.</p>
      <div className="-mx-3 sm:mx-0">
        <HourMatrix days={week} hours={operatingHours} value={selected} onChange={slots => onChange(intervals(slots))}
          label="Horários de funcionamento" />
      </div>
      <p role="status" className="text-sm font-medium text-primary">
        {selected.length ? selected.length + " h selecionadas por semana" : "Selecione pelo menos um horário de funcionamento."}
      </p>
    </div>
  );
}
