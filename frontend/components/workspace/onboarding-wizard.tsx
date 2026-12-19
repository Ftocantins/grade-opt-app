"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/lib/workspace/store";
import {
  CLINIC_SIZE_LABELS,
  DAY_LABELS,
  type ClinicSizeBand,
  type DayOfWeek,
  type OperatingShift,
} from "@/lib/workspace/types";

const DRAFT_KEY = "gradeleve-onboarding-draft-v1";

const ALL_DAYS: DayOfWeek[] = [0, 1, 2, 3, 4, 5, 6];
const TIMEZONES = [
  "America/Sao_Paulo",
  "America/Manaus",
  "America/Fortaleza",
  "America/Recife",
  "America/Belem",
] as const;

interface DraftState {
  step: 1 | 2;
  name: string;
  address: string;
  contactEmail: string;
  institutionalEmail: string;
  sizeBand: ClinicSizeBand;
  timezone: string;
  operatingDays: DayOfWeek[];
  morningEnabled: boolean;
  morningStart: number;
  morningEnd: number;
  afternoonEnabled: boolean;
  afternoonStart: number;
  afternoonEnd: number;
}

const DEFAULT_DRAFT: DraftState = {
  step: 1,
  name: "",
  address: "",
  contactEmail: "",
  institutionalEmail: "",
  sizeBand: "ate_20",
  timezone: "America/Sao_Paulo",
  operatingDays: [0, 1, 2, 3, 4],
  morningEnabled: true,
  morningStart: 8,
  morningEnd: 12,
  afternoonEnabled: true,
  afternoonStart: 13,
  afternoonEnd: 17,
};

/**
 * Minimal 2-step onboarding wizard (Jornada D05, §5.1):
 * - Step 1: Institutional clinic data
 * - Step 2: Operating days & shifts
 * Intentionally excludes mandatory patient/professional setup.
 */
export function OnboardingWizard() {
  const router = useRouter();
  const { createClinic } = useWorkspace();
  const [draft, setDraft] = useState<DraftState>(DEFAULT_DRAFT);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(DRAFT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<DraftState>;
        setDraft((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      // Ignore storage error
    }
  }, []);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage error
    }
  }, [draft]);

  const toggleDay = (day: DayOfWeek) => {
    setDraft((prev) => {
      const exists = prev.operatingDays.includes(day);
      const next = exists
        ? prev.operatingDays.filter((d) => d !== day)
        : [...prev.operatingDays, day].sort((a, b) => a - b);
      return { ...prev, operatingDays: next };
    });
  };

  const handleNextStep = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.name.trim()) {
      setError("Informe o nome da clínica para continuar.");
      return;
    }
    if (!draft.contactEmail.trim() || !draft.contactEmail.includes("@")) {
      setError("Informe um e-mail de contato válido.");
      return;
    }
    setError(null);
    setDraft((prev) => ({ ...prev, step: 2 }));
  };

  const handleFinish = (event: FormEvent) => {
    event.preventDefault();
    if (draft.operatingDays.length === 0) {
      setError("Selecione ao menos um dia de funcionamento.");
      return;
    }

    const shifts: OperatingShift[] = [];
    if (draft.morningEnabled) {
      if (draft.morningEnd <= draft.morningStart) {
        setError("O término do turno da manhã deve ser posterior ao início.");
        return;
      }
      shifts.push({
        id: "manha",
        label: "Manhã",
        startHour: draft.morningStart,
        endHour: draft.morningEnd,
      });
    }
    if (draft.afternoonEnabled) {
      if (draft.afternoonEnd <= draft.afternoonStart) {
        setError("O término do turno da tarde deve ser posterior ao início.");
        return;
      }
      if (
        draft.morningEnabled &&
        draft.afternoonStart < draft.morningEnd
      ) {
        setError("O turno da tarde não pode se sobrepor ao turno da manhã.");
        return;
      }
      shifts.push({
        id: "tarde",
        label: "Tarde",
        startHour: draft.afternoonStart,
        endHour: draft.afternoonEnd,
      });
    }

    if (shifts.length === 0) {
      setError("Ative pelo menos um turno de atendimento.");
      return;
    }

    setError(null);
    const created = createClinic({
      name: draft.name,
      address: draft.address || "Endereço a definir",
      contactEmail: draft.contactEmail,
      institutionalEmail: draft.institutionalEmail || draft.contactEmail,
      sizeBand: draft.sizeBand,
      timezone: draft.timezone,
      operatingDays: draft.operatingDays,
      operatingShifts: shifts,
    });

    try {
      window.sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      // Ignore
    }

    router.push(`/app/${created.id}/dashboard`);
  };

  return (
    <div className="mx-auto w-full max-w-[680px]">
      {/* Step indicator */}
      <div className="mb-8 space-y-3">
        <div className="flex items-center justify-between text-xs font-semibold tracking-[0.05em] text-primary uppercase">
          <span>Etapa {draft.step} de 2</span>
          <span>Configuração inicial mínima</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-stone">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-200"
            style={{ width: draft.step === 1 ? "50%" : "100%" }}
          />
        </div>
      </div>

      <div className="rounded-[32px] border border-rule/80 bg-surface p-6 shadow-subtle sm:p-9">
        {draft.step === 1 ? (
          <form onSubmit={handleNextStep} className="space-y-5" noValidate>
            <div>
              <h1 className="type-heading-sm text-ink">Dados da clínica</h1>
              <p className="mt-1.5 text-sm leading-relaxed text-secondary">
                Configure apenas as informações institucionais básicas.
                Profissionais, pacientes e importação de arquivos serão
                organizados depois, no painel da clínica.
              </p>
            </div>

            {error ? (
              <div
                role="alert"
                className="rounded-2xl border border-error/30 bg-[#FDF3F2] px-4 py-3 text-xs font-medium text-error"
              >
                {error}
              </div>
            ) : null}

            <div>
              <label
                htmlFor="clinic-name"
                className="block text-sm font-medium text-ink"
              >
                Nome da clínica *
              </label>
              <input
                id="clinic-name"
                type="text"
                value={draft.name}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Ex.: Clínica Cuidar Bem"
                required
                className="mt-1.5 min-h-[48px] w-full rounded-[14px] border border-control-border bg-canvas px-4 text-base text-ink placeholder:text-secondary/60"
              />
            </div>

            <div>
              <label
                htmlFor="clinic-address"
                className="block text-sm font-medium text-ink"
              >
                Endereço
              </label>
              <input
                id="clinic-address"
                type="text"
                value={draft.address}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, address: e.target.value }))
                }
                placeholder="Rua, número, cidade - UF"
                className="mt-1.5 min-h-[48px] w-full rounded-[14px] border border-control-border bg-canvas px-4 text-base text-ink placeholder:text-secondary/60"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="clinic-contact-email"
                  className="block text-sm font-medium text-ink"
                >
                  E-mail de contato *
                </label>
                <input
                  id="clinic-contact-email"
                  type="email"
                  value={draft.contactEmail}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      contactEmail: e.target.value,
                    }))
                  }
                  placeholder="contato@clinica.exemplo"
                  required
                  className="mt-1.5 min-h-[48px] w-full rounded-[14px] border border-control-border bg-canvas px-4 text-base text-ink placeholder:text-secondary/60"
                />
              </div>

              <div>
                <label
                  htmlFor="clinic-inst-email"
                  className="block text-sm font-medium text-ink"
                >
                  E-mail institucional
                </label>
                <input
                  id="clinic-inst-email"
                  type="email"
                  value={draft.institutionalEmail}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      institutionalEmail: e.target.value,
                    }))
                  }
                  placeholder="Opcional (pode repetir contato)"
                  className="mt-1.5 min-h-[48px] w-full rounded-[14px] border border-control-border bg-canvas px-4 text-base text-ink placeholder:text-secondary/60"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="clinic-size"
                  className="block text-sm font-medium text-ink"
                >
                  Porte estimado
                </label>
                <select
                  id="clinic-size"
                  value={draft.sizeBand}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      sizeBand: e.target.value as ClinicSizeBand,
                    }))
                  }
                  className="mt-1.5 min-h-[48px] w-full rounded-[14px] border border-control-border bg-canvas px-3 text-base text-ink"
                >
                  {(Object.keys(CLINIC_SIZE_LABELS) as ClinicSizeBand[]).map(
                    (band) => (
                      <option key={band} value={band}>
                        {CLINIC_SIZE_LABELS[band]}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label
                  htmlFor="clinic-tz"
                  className="block text-sm font-medium text-ink"
                >
                  Fuso horário
                </label>
                <select
                  id="clinic-tz"
                  value={draft.timezone}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, timezone: e.target.value }))
                  }
                  className="mt-1.5 min-h-[48px] w-full rounded-[14px] border border-control-border bg-canvas px-3 text-base text-ink"
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl bg-stage-base/55 p-3.5 text-xs text-ink">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <p>
                Este rascunho é salvo localmente durante o preenchimento (dados
                sintéticos de demonstração).
              </p>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" variant="primary" size="md">
                Continuar para funcionamento
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleFinish} className="space-y-6" noValidate>
            <div>
              <h1 className="type-heading-sm text-ink">
                Dias e horários de funcionamento
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-secondary">
                Defina os dias ativos e os turnos da clínica. A grade semanal da
                agenda será construída automaticamente a partir desta
                configuração.
              </p>
            </div>

            {error ? (
              <div
                role="alert"
                className="rounded-2xl border border-error/30 bg-[#FDF3F2] px-4 py-3 text-xs font-medium text-error"
              >
                {error}
              </div>
            ) : null}

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-ink">
                  Dias de atendimento
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        operatingDays: [0, 1, 2, 3, 4],
                      }))
                    }
                    className="rounded-full border border-rule bg-canvas px-3 py-1 text-xs font-medium text-ink hover:bg-stone cursor-pointer"
                  >
                    Seg–Sex
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        operatingDays: [0, 1, 2, 3, 4, 5, 6],
                      }))
                    }
                    className="rounded-full border border-rule bg-canvas px-3 py-1 text-xs font-medium text-ink hover:bg-stone cursor-pointer"
                  >
                    Seg–Dom
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {ALL_DAYS.map((day) => {
                  const selected = draft.operatingDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleDay(day)}
                      className={`inline-flex min-h-[44px] min-w-[56px] items-center justify-center rounded-xl border px-3 text-sm font-medium transition-colors cursor-pointer ${
                        selected
                          ? "border-primary bg-primary text-canvas"
                          : "border-control-border/60 bg-canvas text-ink hover:bg-stone"
                      }`}
                    >
                      {DAY_LABELS[day]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-rule bg-canvas p-4 space-y-3">
                <label className="flex items-center gap-2.5 text-sm font-semibold text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.morningEnabled}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        morningEnabled: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-[#155d49]"
                  />
                  Turno da manhã
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="space-y-1">
                    <span className="text-secondary">Início</span>
                    <select
                      disabled={!draft.morningEnabled}
                      value={draft.morningStart}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          morningStart: Number(e.target.value),
                        }))
                      }
                      className="min-h-[40px] w-full rounded-xl border border-control-border bg-surface px-2 text-sm text-ink disabled:opacity-50"
                    >
                      {[7, 8, 9, 10].map((h) => (
                        <option key={h} value={h}>
                          {String(h).padStart(2, "0")}:00
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-secondary">Término</span>
                    <select
                      disabled={!draft.morningEnabled}
                      value={draft.morningEnd}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          morningEnd: Number(e.target.value),
                        }))
                      }
                      className="min-h-[40px] w-full rounded-xl border border-control-border bg-surface px-2 text-sm text-ink disabled:opacity-50"
                    >
                      {[11, 12, 13].map((h) => (
                        <option key={h} value={h}>
                          {String(h).padStart(2, "0")}:00
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              <div className="rounded-2xl border border-rule bg-canvas p-4 space-y-3">
                <label className="flex items-center gap-2.5 text-sm font-semibold text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.afternoonEnabled}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        afternoonEnabled: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-[#155d49]"
                  />
                  Turno da tarde
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="space-y-1">
                    <span className="text-secondary">Início</span>
                    <select
                      disabled={!draft.afternoonEnabled}
                      value={draft.afternoonStart}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          afternoonStart: Number(e.target.value),
                        }))
                      }
                      className="min-h-[40px] w-full rounded-xl border border-control-border bg-surface px-2 text-sm text-ink disabled:opacity-50"
                    >
                      {[12, 13, 14, 15].map((h) => (
                        <option key={h} value={h}>
                          {String(h).padStart(2, "0")}:00
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-secondary">Término</span>
                    <select
                      disabled={!draft.afternoonEnabled}
                      value={draft.afternoonEnd}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          afternoonEnd: Number(e.target.value),
                        }))
                      }
                      className="min-h-[40px] w-full rounded-xl border border-control-border bg-surface px-2 text-sm text-ink disabled:opacity-50"
                    >
                      {[16, 17, 18, 19, 20].map((h) => (
                        <option key={h} value={h}>
                          {String(h).padStart(2, "0")}:00
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => {
                  setError(null);
                  setDraft((prev) => ({ ...prev, step: 1 }));
                }}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Voltar
              </Button>
              <Button type="submit" variant="primary" size="md">
                <Check className="h-4 w-4" aria-hidden="true" />
                Concluir e abrir dashboard
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
