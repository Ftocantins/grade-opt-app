"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AvailabilityGrid } from "@/components/workspace/availability-grid";
import {
  SAMPLE_INTAKE_SHORTFALL,
  SAMPLE_INTAKE_VIABLE,
  parsePatientIntakeText,
  simulateAdmissionOptimization,
  type AdmissionSimulationResult,
  type IntakeExtractionFlag,
  type PatientIntakeDraft,
  type ProposedSlotAllocation,
} from "@/lib/workspace/admission-simulator";
import { useWorkspace } from "@/lib/workspace/store";
import {
  DAY_LABELS,
  formatHourSlot,
  getClinicHours,
  type Clinic,
  type DayOfWeek,
} from "@/lib/workspace/types";
import { validateNewManualAppointment } from "@/lib/workspace/validator";

/**
 * + Novo paciente intake wizard (Jornada §9.4 & §10, D12–D14):
 * Strictly separates:
 *  - Step 1: Data Entry Mode (IA — texto vs. Formulário manual) -> unified validated draft
 *  - Step 2: Allocation Mode (Otimizada vs. Manual without solver)
 */
export function PatientIntakeWizard({ clinic }: { clinic: Clinic }) {
  const router = useRouter();
  const {
    activeRole,
    managerHasHighImpactDelegation,
    commitOptimizedAdmission,
    commitManualPatientAdmission,
  } = useWorkspace();

  const [entryMode, setEntryMode] = useState<"ai" | "manual">("ai");
  const [step, setStep] = useState<1 | 2>(1);

  // IA text input state
  const [rawText, setRawText] = useState("");
  const [extractionFlags, setExtractionFlags] = useState<
    IntakeExtractionFlag[]
  >([]);
  const [extractedJson, setExtractedJson] = useState<string | null>(null);

  // Unified reviewable draft
  const [draft, setDraft] = useState<PatientIntakeDraft>({
    name: "",
    preferredName: "",
    guardianName: "",
    contactInfo: "",
    requirements: clinic.specialties[0]
      ? [{ specialtyId: clinic.specialties[0].id, hoursPerWeek: 1 }]
      : [],
    availability: [],
    linkedProfessionals: {},
  });
  const [stepError, setStepError] = useState<string | null>(null);

  // Step 2: Allocation mode (D12/D13)
  const [allocationMode, setAllocationMode] = useState<"optimized" | "manual">(
    "optimized"
  );
  const [simulation, setSimulation] =
    useState<AdmissionSimulationResult | null>(null);
  const alternativesDialogRef = useRef<HTMLDialogElement>(null);

  // Manual allocation slots
  const clinicHours = getClinicHours(clinic);
  const [manualSlots, setManualSlots] = useState<ProposedSlotAllocation[]>([]);
  const [pickSpec, setPickSpec] = useState(clinic.specialties[0]?.id ?? "");
  const [pickProf, setPickProf] = useState(clinic.professionals[0]?.id ?? "");
  const [pickDay, setPickDay] = useState<DayOfWeek>(
    clinic.operatingDays[0] ?? 0
  );
  const [pickHour, setPickHour] = useState<number>(clinicHours[0] ?? 8);
  const [manualError, setManualError] = useState<string | null>(null);

  useEffect(() => {
    if (
      simulation &&
      simulation.domainStatus !== "full_admission" &&
      alternativesDialogRef.current &&
      !alternativesDialogRef.current.open
    ) {
      alternativesDialogRef.current.showModal();
    }
  }, [simulation]);

  const handleExtractText = (textToParse?: string) => {
    const source = textToParse ?? rawText;
    if (!source.trim()) {
      setStepError("Cole um texto ou carregue um dos exemplos sintéticos.");
      return;
    }
    const result = parsePatientIntakeText(source, clinic);
    setDraft(result.draft);
    setExtractionFlags(result.flags);
    setExtractedJson(result.extractedJson);
    setStepError(null);
  };

  const setRequirementHours = (specId: string, hours: number) => {
    setDraft((prev) => {
      if (hours <= 0) {
        return {
          ...prev,
          requirements: prev.requirements.filter(
            (r) => r.specialtyId !== specId
          ),
        };
      }
      const exists = prev.requirements.some((r) => r.specialtyId === specId);
      return {
        ...prev,
        requirements: exists
          ? prev.requirements.map((r) =>
              r.specialtyId === specId ? { ...r, hoursPerWeek: hours } : r
            )
          : [...prev.requirements, { specialtyId: specId, hoursPerWeek: hours }],
      };
    });
  };

  const handleGoToStep2 = () => {
    if (!draft.name.trim()) {
      setStepError("Informe o nome do paciente antes de escolher a alocação.");
      return;
    }
    if (draft.requirements.length === 0) {
      setStepError("Selecione ao menos uma especialidade e carga semanal.");
      return;
    }
    if (draft.availability.length === 0) {
      setStepError(
        "Marque ao menos uma janela de disponibilidade semanal para o paciente."
      );
      return;
    }
    setStepError(null);
    setSimulation(null);
    setStep(2);
  };

  const handleRunOptimization = () => {
    const res = simulateAdmissionOptimization(clinic, draft);
    setSimulation(res);
  };

  const handleCommitFull = () => {
    if (!simulation) return;
    const res = commitOptimizedAdmission(clinic.id, draft, simulation, {
      mode: "full_proposal",
    });
    if (res.ok) {
      router.push(`/app/${clinic.id}/schedule`);
    }
  };

  const handleSelectAlternative = (kind: string, title: string) => {
    if (!simulation) return;
    alternativesDialogRef.current?.close();
    const mode =
      kind === "partial_offer" && simulation.proposedSlots.length > 0
        ? "partial_proposal"
        : "record_pending";
    const res = commitOptimizedAdmission(clinic.id, draft, simulation, {
      mode,
      alternativeLabel: title,
    });
    if (res.ok) {
      router.push(
        mode === "partial_proposal"
          ? `/app/${clinic.id}/schedule`
          : `/app/${clinic.id}/optimization`
      );
    }
  };

  const handleAddManualSlot = () => {
    setManualError(null);
    // Validate against clinic using a synthetic candidate patient check
    const tempClinic: Clinic = {
      ...clinic,
      patients: [
        ...clinic.patients,
        {
          id: "temp-new-pat",
          name: draft.name,
          active: true,
          requirements: draft.requirements,
          availability: draft.availability,
        },
      ],
    };
    const check = validateNewManualAppointment(
      tempClinic,
      {
        patientId: "temp-new-pat",
        professionalId: pickProf,
        specialtyId: pickSpec,
        day: pickDay,
        hour: pickHour,
      },
      { role: activeRole, managerHasHighImpactDelegation }
    );

    if (!check.valid) {
      setManualError(
        check.violations[0]?.message ?? "Conflito detectado neste horário."
      );
      return;
    }

    if (
      manualSlots.some((s) => s.day === pickDay && s.hour === pickHour)
    ) {
      setManualError("Você já selecionou este horário para o novo paciente.");
      return;
    }

    setManualSlots((prev) => [
      ...prev,
      {
        specialtyId: pickSpec,
        professionalId: pickProf,
        day: pickDay,
        hour: pickHour,
      },
    ]);
  };

  const handleCommitManual = () => {
    const res = commitManualPatientAdmission(clinic.id, draft, manualSlots);
    if (res.ok) {
      router.push(`/app/${clinic.id}/schedule`);
    }
  };

  return (
    <div className="mx-auto max-w-[960px] space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href={`/app/${clinic.id}/patients`}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-secondary hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar para pacientes
        </Link>
        <span className="text-xs font-semibold tracking-[0.05em] text-primary uppercase">
          Etapa {step} de 2 · Admissão de paciente
        </span>
      </div>

      <header>
        <h1 className="type-heading-sm text-ink">Novo paciente</h1>
        <p className="mt-1 text-sm text-secondary">
          Preencha os dados por texto (IA) ou formulário manual, revise a ficha
          e escolha separadamente entre alocação otimizada ou manual.
        </p>
      </header>

      {stepError ? (
        <div
          role="alert"
          className="rounded-2xl border border-error/30 bg-[#FDF3F2] px-4 py-3 text-xs font-medium text-error"
        >
          {stepError}
        </div>
      ) : null}

      {step === 1 ? (
        <div className="space-y-6">
          {/* Entry mode switcher */}
          <div
            role="tablist"
            aria-label="Modo de entrada dos dados"
            className="inline-flex rounded-2xl border border-rule bg-stone p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={entryMode === "ai"}
              onClick={() => setEntryMode("ai")}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 text-sm font-medium cursor-pointer ${
                entryMode === "ai"
                  ? "bg-surface text-ink shadow-subtle"
                  : "text-secondary hover:text-ink"
              }`}
            >
              <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
              IA — texto livre
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={entryMode === "manual"}
              onClick={() => setEntryMode("manual")}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 text-sm font-medium cursor-pointer ${
                entryMode === "manual"
                  ? "bg-surface text-ink shadow-subtle"
                  : "text-secondary hover:text-ink"
              }`}
            >
              <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
              Formulário manual
            </button>
          </div>

          {entryMode === "ai" ? (
            <section className="rounded-[28px] border border-rule/80 bg-surface p-6 shadow-subtle space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-ink">
                    Colar mensagem ou e-mail de admissão
                  </h2>
                  <p className="text-xs text-secondary">
                    Extração sintética local em JSON estruturado com revisão
                    obrigatória antes de salvar.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRawText(SAMPLE_INTAKE_VIABLE);
                      handleExtractText(SAMPLE_INTAKE_VIABLE);
                    }}
                    className="rounded-full border border-primary/35 bg-stage-base/60 px-3 py-1 text-xs font-medium text-primary hover:bg-stage-base cursor-pointer"
                  >
                    Exemplo viável
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRawText(SAMPLE_INTAKE_SHORTFALL);
                      handleExtractText(SAMPLE_INTAKE_SHORTFALL);
                    }}
                    className="rounded-full border border-warning/35 bg-[#FDF8EE] px-3 py-1 text-xs font-medium text-warning hover:bg-[#FAF0D9] cursor-pointer"
                  >
                    Exemplo com déficit (Fono)
                  </button>
                </div>
              </div>

              <textarea
                rows={4}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Ex.: Paciente I precisa de 1h de Psicologia e 1h de Terapia Ocupacional por semana, disponível de segunda a sexta à tarde..."
                aria-label="Texto de admissão do paciente"
                className="w-full rounded-2xl border border-control-border bg-canvas p-4 text-sm text-ink placeholder:text-secondary/60"
              />

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="primary"
                  size="compact"
                  onClick={() => handleExtractText()}
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Extrair campos para revisão
                </Button>
              </div>

              {extractionFlags.length > 0 ? (
                <div className="space-y-2 rounded-2xl border border-warning/30 bg-[#FDF8EE] p-4 text-xs">
                  <p className="font-semibold text-warning">
                    Campos sinalizados para revisão ({extractionFlags.length})
                  </p>
                  <ul className="space-y-1 text-ink">
                    {extractionFlags.map((flag, idx) => (
                      <li key={idx}>
                        • <strong>{flag.field}:</strong> {flag.message}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {extractedJson ? (
                <details className="rounded-2xl border border-rule bg-canvas p-3 text-xs">
                  <summary className="cursor-pointer font-medium text-secondary">
                    Ver JSON estruturado extraído (validação local)
                  </summary>
                  <pre className="mt-2 overflow-x-auto font-mono text-[0.71875rem] text-ink">
                    {extractedJson}
                  </pre>
                </details>
              ) : null}
            </section>
          ) : null}

          {/* Unified reviewable patient form */}
          <section className="rounded-[28px] border border-rule/80 bg-surface p-6 shadow-subtle space-y-6">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Revisão da ficha validada
              </h2>
              <p className="text-xs text-secondary">
                Tanto a entrada por IA quanto o formulário convergem para este
                mesmo contrato antes da alocação.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="space-y-1 text-sm">
                <span className="font-medium text-ink">Nome do paciente *</span>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Ex.: Paciente I"
                  className="min-h-[44px] w-full rounded-xl border border-control-border bg-canvas px-3 text-ink"
                />
              </label>
              <label className="space-y-1 text-sm">
                <span className="font-medium text-ink">Responsável</span>
                <input
                  type="text"
                  value={draft.guardianName}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      guardianName: e.target.value,
                    }))
                  }
                  placeholder="Opcional"
                  className="min-h-[44px] w-full rounded-xl border border-control-border bg-canvas px-3 text-ink"
                />
              </label>
            </div>

            <div>
              <p className="text-sm font-medium text-ink">
                Especialidades e carga semanal *
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {clinic.specialties.map((spec) => {
                  const hours =
                    draft.requirements.find((r) => r.specialtyId === spec.id)
                      ?.hoursPerWeek ?? 0;
                  return (
                    <div
                      key={spec.id}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-rule bg-canvas p-3"
                    >
                      <span className="text-xs font-semibold text-ink">
                        {spec.name}
                      </span>
                      <select
                        aria-label={`Carga de ${spec.name}`}
                        value={hours}
                        onChange={(e) =>
                          setRequirementHours(spec.id, Number(e.target.value))
                        }
                        className="min-h-[36px] rounded-xl border border-control-border bg-surface px-2 text-xs text-ink"
                      >
                        {[0, 1, 2, 3, 4, 5, 6].map((h) => (
                          <option key={h} value={h}>
                            {h === 0 ? "0 h" : `${h} h/sem`}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-rule/75 pt-5">
              <p className="mb-3 text-sm font-medium text-ink">
                Disponibilidade semanal do paciente *
              </p>
              <AvailabilityGrid
                clinic={clinic}
                value={draft.availability}
                onChange={(next) =>
                  setDraft((prev) => ({ ...prev, availability: next }))
                }
              />
            </div>

            <div className="flex justify-end border-t border-rule/75 pt-4">
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={handleGoToStep2}
              >
                Escolher modo de alocação
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </section>
        </div>
      ) : (
        /* STEP 2: Allocation Mode (Otimizada vs Manual) */
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <button
              type="button"
              aria-pressed={allocationMode === "optimized"}
              onClick={() => setAllocationMode("optimized")}
              className={`rounded-[24px] border p-5 text-left transition-colors cursor-pointer ${
                allocationMode === "optimized"
                  ? "border-primary bg-stage-base/60 ring-2 ring-primary/25"
                  : "border-rule bg-surface hover:bg-stone/50"
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
                Alocação otimizada (principal)
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-secondary">
                Aciona o motor matemático (simulação CP-SAT) para propor
                encaixes respeitando disponibilidade, vínculos e carga, ou
                diagnosticar alternativas diante de déficit.
              </p>
            </button>

            <button
              type="button"
              aria-pressed={allocationMode === "manual"}
              onClick={() => setAllocationMode("manual")}
              className={`rounded-[24px] border p-5 text-left transition-colors cursor-pointer ${
                allocationMode === "manual"
                  ? "border-primary bg-stage-base/60 ring-2 ring-primary/25"
                  : "border-rule bg-surface hover:bg-stone/50"
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                <SlidersHorizontal
                  className="h-4 w-4 text-primary"
                  aria-hidden="true"
                />
                Alocação manual (sem solver)
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-secondary">
                Fixa horários e profissionais diretamente com validação de
                conflitos, sem acionar o motor nem reorganizar outras sessões
                (D13).
              </p>
            </button>
          </div>

          {allocationMode === "optimized" ? (
            <section className="rounded-[28px] border border-rule/80 bg-surface p-6 shadow-subtle space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-ink">
                    Simulação de admissão · {draft.name}
                  </h2>
                  <p className="text-xs text-secondary">
                    Demanda:{" "}
                    {draft.requirements
                      .map((r) => {
                        const s = clinic.specialties.find(
                          (sp) => sp.id === r.specialtyId
                        );
                        return `${s?.name ?? r.specialtyId} (${r.hoursPerWeek}h)`;
                      })
                      .join(", ")}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="primary"
                  size="compact"
                  onClick={handleRunOptimization}
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Executar otimização
                </Button>
              </div>

              {simulation ? (
                <div className="space-y-4 rounded-2xl border border-rule bg-canvas p-5">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <span className="rounded-full bg-stone px-2.5 py-0.5 text-ink">
                      Solver: {simulation.solverStatus}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 ${
                        simulation.domainStatus === "full_admission"
                          ? "bg-stage-base text-primary"
                          : "bg-warning/15 text-warning"
                      }`}
                    >
                      Status: {simulation.domainStatus}
                    </span>
                  </div>

                  <p className="text-sm text-ink">{simulation.summary}</p>

                  {simulation.proposedSlots.length > 0 ? (
                    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {simulation.proposedSlots.map((slot, i) => {
                        const spec = clinic.specialties.find(
                          (s) => s.id === slot.specialtyId
                        );
                        const prof = clinic.professionals.find(
                          (p) => p.id === slot.professionalId
                        );
                        return (
                          <li
                            key={i}
                            className="rounded-xl border border-primary/25 bg-stage-base/55 p-3 text-xs"
                          >
                            <p className="font-semibold text-ink">
                              {DAY_LABELS[slot.day]} {formatHourSlot(slot.hour)}{" "}
                              · {spec?.name}
                            </p>
                            <p className="text-secondary">{prof?.name}</p>
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}

                  {simulation.domainStatus === "full_admission" ? (
                    <div className="flex flex-wrap gap-3 pt-2">
                      <Button
                        type="button"
                        variant="primary"
                        size="compact"
                        onClick={handleCommitFull}
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                        Criar proposta na agenda
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="compact"
                      onClick={() => alternativesDialogRef.current?.showModal()}
                    >
                      Abrir modal de alternativas
                    </Button>
                  )}
                </div>
              ) : (
                <p className="rounded-2xl bg-stone/60 p-4 text-xs text-secondary">
                  Clique em <strong>Executar otimização</strong> para verificar
                  encaixes compatíveis na agenda vigente ({clinic.scheduleVersion.version}).
                </p>
              )}
            </section>
          ) : (
            /* Manual allocation panel (D13) */
            <section className="rounded-[28px] border border-rule/80 bg-surface p-6 shadow-subtle space-y-5">
              <div>
                <h2 className="text-base font-semibold text-ink">
                  Seleção manual de horários (sem acionar o motor)
                </h2>
                <p className="text-xs text-secondary">
                  Cada horário adicionado é validado contra disponibilidade,
                  habilitação e exclusividade sem alterar outras agendas.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="space-y-1 text-xs">
                  <span className="text-secondary">Especialidade</span>
                  <select
                    value={pickSpec}
                    onChange={(e) => setPickSpec(e.target.value)}
                    className="min-h-[40px] w-full rounded-xl border border-control-border bg-canvas px-2.5 text-sm text-ink"
                  >
                    {clinic.specialties.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs">
                  <span className="text-secondary">Profissional</span>
                  <select
                    value={pickProf}
                    onChange={(e) => setPickProf(e.target.value)}
                    className="min-h-[40px] w-full rounded-xl border border-control-border bg-canvas px-2.5 text-sm text-ink"
                  >
                    {clinic.professionals.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs">
                  <span className="text-secondary">Dia</span>
                  <select
                    value={pickDay}
                    onChange={(e) =>
                      setPickDay(Number(e.target.value) as DayOfWeek)
                    }
                    className="min-h-[40px] w-full rounded-xl border border-control-border bg-canvas px-2.5 text-sm text-ink"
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
                    value={pickHour}
                    onChange={(e) => setPickHour(Number(e.target.value))}
                    className="min-h-[40px] w-full rounded-xl border border-control-border bg-canvas px-2.5 text-sm text-ink"
                  >
                    {clinicHours.map((h) => (
                      <option key={h} value={h}>
                        {formatHourSlot(h)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {manualError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-error/30 bg-[#FDF3F2] px-3.5 py-2.5 text-xs font-medium text-error"
                >
                  {manualError}
                </div>
              ) : null}

              <Button
                type="button"
                variant="outline"
                size="compact"
                onClick={handleAddManualSlot}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Validar e adicionar horário
              </Button>

              {manualSlots.length > 0 ? (
                <ul className="space-y-2 border-t border-rule/75 pt-4">
                  {manualSlots.map((slot, idx) => {
                    const spec = clinic.specialties.find(
                      (s) => s.id === slot.specialtyId
                    );
                    const prof = clinic.professionals.find(
                      (p) => p.id === slot.professionalId
                    );
                    return (
                      <li
                        key={idx}
                        className="flex items-center justify-between rounded-xl border border-rule bg-canvas px-3.5 py-2.5 text-xs"
                      >
                        <span className="font-medium text-ink">
                          {DAY_LABELS[slot.day]} {formatHourSlot(slot.hour)} ·{" "}
                          {spec?.name} ({prof?.name})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setManualSlots((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          aria-label="Remover horário"
                          className="text-error hover:underline cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : null}

              <div className="flex justify-end border-t border-rule/75 pt-4">
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={handleCommitManual}
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Salvar paciente e horários manuais
                </Button>
              </div>
            </section>
          )}

          <div>
            <Button
              type="button"
              variant="ghost"
              size="compact"
              onClick={() => setStep(1)}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Voltar para revisão dos dados
            </Button>
          </div>
        </div>
      )}

      {/* Native <dialog> Alternatives Modal for insufficient capacity (§10.2) */}
      <dialog
        ref={alternativesDialogRef}
        aria-label="Alternativas diante de capacidade insuficiente"
        className="workspace-modal-dialog"
        onClick={(e) => {
          if (e.target === alternativesDialogRef.current) {
            alternativesDialogRef.current?.close();
          }
        }}
      >
        <div className="flex max-h-[82dvh] flex-col">
          <div className="flex items-start justify-between gap-3 border-b border-rule/80 bg-[#FDF8EE] px-5 py-4">
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-warning"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-base font-semibold text-ink">
                  Capacidade insuficiente — compare alternativas
                </h2>
                <p className="mt-0.5 text-xs text-secondary">
                  A grade vigente permanece preservada até a sua decisão.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => alternativesDialogRef.current?.close()}
              aria-label="Fechar modal de alternativas"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-secondary hover:bg-surface hover:text-ink cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-4 overflow-y-auto p-5">
            {simulation?.shortfalls.length ? (
              <div className="rounded-2xl border border-rule bg-canvas p-4 text-xs">
                <p className="font-semibold text-ink">
                  Déficit diagnosticado por especialidade
                </p>
                <ul className="mt-2 space-y-1 text-secondary">
                  {simulation.shortfalls.map((sf) => {
                    const spec = clinic.specialties.find(
                      (s) => s.id === sf.specialtyId
                    );
                    return (
                      <li key={sf.specialtyId}>
                        • <strong className="text-ink">{spec?.name}:</strong>{" "}
                        {sf.allocatedHours} h possíveis de {sf.requestedHours} h
                        solicitadas (faltam {sf.missingHours} h/sem)
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            <div className="space-y-2.5">
              {simulation?.alternatives.map((alt) => (
                <button
                  key={alt.id}
                  type="button"
                  onClick={() => handleSelectAlternative(alt.kind, alt.title)}
                  className="flex w-full items-start justify-between gap-3 rounded-2xl border border-rule bg-surface p-4 text-left transition-colors hover:border-primary/45 hover:bg-stage-base/45 cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-semibold text-ink">{alt.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-secondary">
                      {alt.description}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-stone px-2.5 py-0.5 text-[0.6875rem] font-semibold uppercase text-ink">
                    Impacto {alt.impact}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </dialog>
    </div>
  );
}
