"use client";

import { useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Calendar, Link2, Sparkles, Clock, Check } from "lucide-react";
import {
  SCHEDULE_VIEWS,
  TIME_WINDOWS,
  WEEK_DAYS,
  type ScheduleSlot,
  type ScheduleViewKey,
  type SpecialtyId,
} from "@/lib/content/landing";

function specialtySurfaceClasses(specialty?: SpecialtyId): string {
  switch (specialty) {
    case "psicologia":
      return "bg-honeydew border-[#D6E3AF] text-ink";
    case "fonoaudiologia":
      return "bg-soft-blue/75 border-[#9EC8F8] text-ink";
    case "terapia_ocupacional":
      return "bg-lavender/55 border-[#BCA3F7] text-ink";
    default:
      return "bg-stone border-rule text-ink";
  }
}

function SlotCard({ slot }: { slot: ScheduleSlot }) {
  if (slot.kind === "available") {
    return (
      <div className="flex h-full min-h-[76px] flex-col justify-between rounded-[10px] border border-dashed border-control-border/70 bg-canvas/85 p-2.5 text-left">
        <span className="text-[0.6875rem] font-semibold tracking-[0.02em] text-primary">
          {slot.specialtyLabel}
        </span>
        <div className="mt-1">
          <p className="text-xs font-medium text-ink">{slot.subjectLabel}</p>
          <p className="text-[0.6875rem] text-secondary">{slot.secondaryLabel}</p>
        </div>
      </div>
    );
  }

  if (slot.kind === "proposal") {
    return (
      <div className="flex h-full min-h-[76px] flex-col justify-between rounded-[10px] border-2 border-dashed border-primary bg-stage-base p-2.5 text-left shadow-subtle">
        <div className="flex items-center justify-between gap-1">
          <span className="inline-flex items-center gap-1 text-[0.6875rem] font-semibold text-primary">
            <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
            {slot.specialtyLabel}
          </span>
        </div>
        <div className="mt-1">
          <p className="text-xs font-semibold text-ink">{slot.subjectLabel}</p>
          <p className="text-[0.6875rem] text-secondary">{slot.secondaryLabel}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex h-full min-h-[76px] flex-col justify-between rounded-[10px] border p-2.5 text-left ${specialtySurfaceClasses(
        slot.specialty
      )}`}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="text-[0.6875rem] font-semibold text-ink">
          {slot.specialtyLabel}
        </span>
        {slot.careLink ? (
          <Link2
            className="h-3 w-3 shrink-0 text-primary"
            aria-label="Vínculo terapêutico preservado"
          />
        ) : null}
      </div>
      <div className="mt-1">
        <p className="text-xs font-medium text-ink">{slot.subjectLabel}</p>
        <p className="text-[0.6875rem] text-secondary">{slot.secondaryLabel}</p>
      </div>
    </div>
  );
}

const VIEW_ORDER: ScheduleViewKey[] = ["clinica", "profissional", "paciente"];

/**
 * Hero wide product stage ("grade em ação").
 * Desktop renders the full Seg–Sex weekly matrix + floating "Novo paciente" proposal card.
 * Mobile renders a readable, structured day-slice list so nothing is squished or illegible.
 */
export function HeroScheduleStage() {
  const fixture = SCHEDULE_VIEWS.clinica;

  return (
    <figure className="mx-auto mt-10 w-full max-w-[1200px] md:mt-12">
      <div className="product-atmosphere relative overflow-hidden rounded-[28px] p-4 sm:rounded-[40px] sm:p-6 md:rounded-[48px] md:p-8 lg:p-10">
        <div className="rounded-[24px] border border-surface/90 bg-surface/95 p-4 shadow-floating sm:rounded-[28px] sm:p-6">
          {/* Top toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule/75 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-stage-base text-primary">
                <Calendar className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink sm:text-[0.9375rem]">
                  {fixture.heading}
                </p>
                <p className="text-xs text-secondary">{fixture.contextLine}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full border border-rule bg-stone px-3 py-1 font-medium text-ink">
                Clínica
              </span>
              <span className="rounded-full px-3 py-1 text-secondary">
                Profissional
              </span>
              <span className="rounded-full px-3 py-1 text-secondary">
                Paciente
              </span>
            </div>
          </div>

          {/* Desktop / tablet weekly grid + proposal side card */}
          <div className="mt-5 hidden gap-5 md:grid md:grid-cols-[minmax(0,1fr)_250px] lg:grid-cols-[minmax(0,1fr)_272px]">
            <div className="overflow-x-auto">
              <div className="min-w-[540px]">
                <div className="grid grid-cols-[72px_repeat(5,minmax(0,1fr))] gap-2 pb-2">
                  <div className="text-[0.6875rem] font-semibold tracking-[0.04em] text-secondary uppercase">
                    Horário
                  </div>
                  {WEEK_DAYS.map((day) => (
                    <div
                      key={day}
                      className="rounded-lg bg-stone/80 px-2 py-1 text-center text-xs font-semibold text-ink"
                    >
                      {day}
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  {TIME_WINDOWS.map((windowLabel, timeIndex) => (
                    <div
                      key={windowLabel}
                      className="grid grid-cols-[72px_repeat(5,minmax(0,1fr))] gap-2"
                    >
                      <div className="tabular-nums flex items-start pt-2 text-xs font-medium text-secondary">
                        {windowLabel}
                      </div>
                      {WEEK_DAYS.map((day, dayIndex) => {
                        const slot = fixture.slots.find(
                          (item) =>
                            item.dayIndex === dayIndex &&
                            item.timeIndex === timeIndex
                        );
                        return (
                          <div key={`${day}-${windowLabel}`} className="min-w-0">
                            {slot ? (
                              <SlotCard slot={slot} />
                            ) : (
                              <div
                                aria-hidden="true"
                                className="h-full min-h-[76px] rounded-[10px] border border-rule/45 bg-canvas/55"
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Floating "Novo paciente" proposal summary card */}
            <aside
              aria-label="Resumo ilustrativo de proposta de encaixe"
              className="flex flex-col justify-between rounded-[20px] border border-rule/80 bg-canvas p-4 shadow-subtle"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold tracking-[0.04em] text-primary uppercase">
                    Novo paciente
                  </span>
                  <span className="rounded-full bg-stage-base px-2.5 py-0.5 text-[0.6875rem] font-medium text-primary">
                    Em revisão
                  </span>
                </div>

                <p className="mt-3 text-sm font-semibold text-ink">
                  Paciente A · Psicologia
                </p>
                <p className="mt-1 text-xs leading-relaxed text-secondary">
                  Demanda semanal: 2 sessões de 1h no turno da manhã, preservando
                  vínculo com Profissional 1.
                </p>

                <div className="mt-4 space-y-2.5 rounded-[14px] border border-primary/25 bg-stage-base/65 p-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                    <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    <span>Encaixe sugerido: Qui 10h–11h</span>
                  </div>
                  <p className="text-[0.75rem] leading-relaxed text-secondary">
                    Janela compatível sem deslocar atendimentos existentes.
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2 border-t border-rule/75 pt-3 text-[0.75rem] text-secondary">
                <div className="flex items-center gap-2 text-ink">
                  <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                  <span>Vínculo terapêutico respeitado</span>
                </div>
                <p>Alteração aguarda validação e confirmação da equipe.</p>
              </div>
            </aside>
          </div>

          {/* Mobile readable day-slice view */}
          <div className="mt-4 space-y-3 md:hidden">
            <div className="rounded-[16px] border border-primary/30 bg-stage-base/70 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-primary uppercase">
                  Proposta de encaixe · Em revisão
                </span>
                <span className="tabular-nums text-xs font-medium text-ink">
                  Qui 10h–11h
                </span>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-ink">
                Paciente A · Psicologia (Profissional 1)
              </p>
              <p className="mt-1 text-xs text-secondary">
                Vínculo preservado e janela compatível. Não publicado
                automaticamente.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {fixture.slots.slice(0, 4).map((slot) => (
                <div
                  key={slot.id}
                  className="rounded-[12px] border border-rule/70 bg-canvas p-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-secondary">
                    <span className="font-semibold text-ink">
                      {WEEK_DAYS[slot.dayIndex]} · {TIME_WINDOWS[slot.timeIndex]}
                    </span>
                    <span>{slot.specialtyLabel}</span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-ink">
                    {slot.subjectLabel} ·{" "}
                    <span className="text-secondary">{slot.secondaryLabel}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Legend */}
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-rule/70 pt-4 text-xs text-secondary">
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-3 w-3 rounded-[4px] border border-[#D6E3AF] bg-honeydew"
              />
              Psicologia
            </span>
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-3 w-3 rounded-[4px] border border-[#9EC8F8] bg-soft-blue/80"
              />
              Fonoaudiologia
            </span>
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-3 w-3 rounded-[4px] border border-[#BCA3F7] bg-lavender/65"
              />
              Terapia Ocupacional
            </span>
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-3 w-3 rounded-[4px] border border-dashed border-primary bg-stage-base"
              />
              Proposta de encaixe
            </span>
          </div>
        </div>
      </div>

      <figcaption className="mt-3 text-center text-sm text-secondary">
        Demonstração ilustrativa do produto com dados sintéticos (Clínica Exemplo,
        Equipe A e Pacientes A/B/C).
      </figcaption>
    </figure>
  );
}

/**
 * Interactive chapter stage ("Uma agenda que acompanha a clínica").
 * Implements an accessible WAI-ARIA tablist switching between Clínica,
 * Profissional, and Paciente synthetic schedule views.
 */
export function InteractiveScheduleChapter() {
  const [activeView, setActiveView] = useState<ScheduleViewKey>("clinica");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const baseId = useId();
  const fixture = SCHEDULE_VIEWS[activeView];

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number
  ) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % VIEW_ORDER.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + VIEW_ORDER.length) % VIEW_ORDER.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = VIEW_ORDER.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const nextKey = VIEW_ORDER[nextIndex];
      if (nextKey) {
        setActiveView(nextKey);
        tabRefs.current[nextIndex]?.focus();
      }
    }
  };

  return (
    <div className="product-atmosphere-soft rounded-[32px] p-4 sm:rounded-[40px] sm:p-6 md:rounded-[48px] md:p-7">
      <div className="rounded-[24px] border border-surface bg-surface p-4 shadow-floating sm:p-6">
        {/* Accessible tablist */}
        <div
          role="tablist"
          aria-label="Perspectivas ilustrativas da agenda"
          className="flex gap-1 overflow-x-auto border-b border-rule/80"
        >
          {VIEW_ORDER.map((key, index) => {
            const view = SCHEDULE_VIEWS[key];
            const isSelected = activeView === key;
            const tabId = `${baseId}-tab-${key}`;
            return (
              <button
                key={key}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                id={tabId}
                type="button"
                role="tab"
                aria-selected={isSelected}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setActiveView(key)}
                onKeyDown={(event) => handleKeyDown(event, index)}
                className={`relative min-h-[44px] shrink-0 px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? "text-primary"
                    : "text-secondary hover:text-ink"
                }`}
              >
                {view.label}
                {isSelected ? (
                  <span
                    aria-hidden="true"
                    className="absolute right-2 bottom-0 left-2 border-b-[3px] border-primary"
                  />
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Active tab panel */}
        <div
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${activeView}`}
          className="mt-5 space-y-4"
        >
          <div>
            <p className="text-sm font-semibold text-ink">{fixture.heading}</p>
            <p className="mt-0.5 text-xs text-secondary">{fixture.contextLine}</p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {fixture.slots.slice(0, 4).map((slot) => (
              <div key={slot.id} className="space-y-1">
                <p className="tabular-nums text-[0.6875rem] font-semibold text-secondary uppercase">
                  {WEEK_DAYS[slot.dayIndex]} · {TIME_WINDOWS[slot.timeIndex]}
                </p>
                <SlotCard slot={slot} />
              </div>
            ))}
          </div>

          {/* Detail panel for selected slot */}
          <div className="rounded-[16px] border border-rule/80 bg-stone/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-ink">
                {fixture.selectedDetail.title}
              </p>
              <span className="rounded-full bg-stage-base px-2.5 py-0.5 text-xs font-medium text-primary">
                {fixture.selectedDetail.status}
              </span>
            </div>
            <dl className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-secondary">Especialidade e horário</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {fixture.selectedDetail.specialty} · {fixture.selectedDetail.time}
                </dd>
              </div>
              <div>
                <dt className="text-secondary">Vínculo e disponibilidade</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {fixture.selectedDetail.careLink}
                </dd>
              </div>
            </dl>
          </div>

          <p className="text-xs leading-relaxed text-secondary">
            {fixture.summaryText} Demonstração ilustrativa do produto.
          </p>
        </div>
      </div>
    </div>
  );
}
