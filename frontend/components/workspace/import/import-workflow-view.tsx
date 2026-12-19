"use client";

import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  FileSpreadsheet,
  FileUp,
  HelpCircle,
  ShieldCheck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  MAX_IMPORT_BATCH_FILES,
  canConsolidateImportBatch,
  validateImportFiles,
} from "@/lib/workspace/import-simulator";
import { useWorkspace } from "@/lib/workspace/store";
import type { Clinic } from "@/lib/workspace/types";

/**
 * Assisted Import workflow (Jornada §5.2, D06–D07):
 * - Accepts CSV, XLSX, PDF, DOCX (up to MAX_IMPORT_BATCH_FILES per batch).
 * - Staging preview + traceable blocking flags (Q&A or manual input).
 * - Consolidation remains locked while any blocking flag is unresolved.
 * - Minimal-data "Preciso de assistência humana" native <dialog> escalation.
 */
export function ImportWorkflowView({ clinic }: { clinic: Clinic }) {
  const {
    startImportBatch,
    resolveImportFlag,
    consolidateImportBatch,
    requestHumanImportSupport,
  } = useWorkspace();

  const [selectedBatchId, setSelectedBatchId] = useState<string>(
    clinic.importBatches[0]?.id ?? ""
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [manualFlagValues, setManualFlagValues] = useState<
    Record<string, string>
  >({});
  const [supportNote, setSupportNote] = useState("");
  const supportDialogRef = useRef<HTMLDialogElement>(null);

  const activeBatch =
    clinic.importBatches.find((b) => b.id === selectedBatchId) ??
    clinic.importBatches[0];

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;
    const names = Array.from(fileList).map((f) => f.name);
    const validation = validateImportFiles(names);
    if (!validation.valid) {
      setUploadError(validation.error ?? "Arquivos inválidos.");
      return;
    }
    setUploadError(null);
    const created = startImportBatch(clinic.id, names);
    setSelectedBatchId(created.id);
    setFeedback(
      `Lote com ${names.length} arquivo(s) enviado para staging (extração simulada).`
    );
    event.target.value = "";
  };

  const handleDemoBatch = () => {
    setUploadError(null);
    const created = startImportBatch(clinic.id);
    setSelectedBatchId(created.id);
    setFeedback(
      "Lote demonstrativo (4 arquivos: XLSX, CSV, PDF OCR e DOCX) criado em staging."
    );
  };

  const blockingRemaining = activeBatch
    ? activeBatch.flags.filter(
        (f) => f.severity === "bloqueante" && !f.resolved
      ).length
    : 0;
  const readyToConsolidate = activeBatch
    ? canConsolidateImportBatch(activeBatch)
    : false;

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-[0.06em] text-primary uppercase">
            Migração assistida · até {MAX_IMPORT_BATCH_FILES} arquivos por lote
          </p>
          <h1 className="type-heading-sm mt-1 text-ink">
            Importação assistida de arquivos
          </h1>
          <p className="mt-1 text-sm text-secondary">
            Aproveite planilhas e documentos existentes (CSV, XLSX, PDF e DOCX).
            Ambiguidades são sinalizadas em staging e revisadas antes de
            consolidar a grade.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="compact"
          onClick={handleDemoBatch}
        >
          <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
          Carregar lote demonstrativo
        </Button>
      </header>

      {/* Dropzone */}
      <section className="rounded-[28px] border border-dashed border-control-border bg-surface p-6 text-center shadow-subtle">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-stage-base text-primary">
          <FileUp className="h-6 w-6" aria-hidden="true" />
        </span>
        <h2 className="mt-3 text-base font-semibold text-ink">
          Enviar arquivos heterogêneos para staging
        </h2>
        <p className="mt-1 text-xs text-secondary">
          Formatos aceitos: CSV, XLSX, PDF e DOCX (até {MAX_IMPORT_BATCH_FILES}{" "}
          arquivos por lote — limite configurável). Extração simulada localmente
          nesta prévia.
        </p>

        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-2xl border border-ink/30 bg-canvas px-4 text-sm font-medium text-ink hover:bg-stone">
            <span>Selecionar arquivos</span>
            <input
              type="file"
              multiple
              accept=".csv,.xlsx,.pdf,.docx"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
        </div>

        {uploadError ? (
          <p
            role="alert"
            className="mt-3 text-xs font-semibold text-error"
          >
            {uploadError}
          </p>
        ) : null}
      </section>

      {feedback ? (
        <div
          role="status"
          className="rounded-2xl border border-primary/25 bg-stage-base/60 px-4 py-3 text-xs font-medium text-ink"
        >
          {feedback}
        </div>
      ) : null}

      {/* Active batch staging & flags */}
      {activeBatch ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          {/* Files & counts */}
          <section className="space-y-4 rounded-[28px] border border-rule/80 bg-surface p-6 shadow-subtle">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-ink">
                Lote em staging
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  activeBatch.status === "consolidado"
                    ? "bg-stage-base text-primary"
                    : activeBatch.status === "pronto"
                      ? "bg-soft-blue/75 text-ink"
                      : "bg-warning/15 text-warning"
                }`}
              >
                {activeBatch.status === "consolidado"
                  ? "Consolidado"
                  : activeBatch.status === "pronto"
                    ? "Pronto para consolidar"
                    : "Com flags pendentes"}
              </span>
            </div>

            <dl className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-stone/65 p-3">
                <dt className="text-[0.6875rem] text-secondary">Profissionais</dt>
                <dd className="tabular-nums mt-0.5 text-lg font-semibold text-ink">
                  {activeBatch.extractedCounts.professionals}
                </dd>
              </div>
              <div className="rounded-xl bg-stone/65 p-3">
                <dt className="text-[0.6875rem] text-secondary">Pacientes</dt>
                <dd className="tabular-nums mt-0.5 text-lg font-semibold text-ink">
                  {activeBatch.extractedCounts.patients}
                </dd>
              </div>
              <div className="rounded-xl bg-stone/65 p-3">
                <dt className="text-[0.6875rem] text-secondary">Horários</dt>
                <dd className="tabular-nums mt-0.5 text-lg font-semibold text-ink">
                  {activeBatch.extractedCounts.appointments}
                </dd>
              </div>
            </dl>

            <ul className="space-y-2 border-t border-rule/75 pt-4 text-xs">
              {activeBatch.files.map((file) => (
                <li
                  key={file.name}
                  className="flex items-center justify-between gap-2 rounded-xl border border-rule bg-canvas px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">
                      {file.name}
                    </p>
                    <p className="text-[0.6875rem] text-secondary">
                      {file.parser} · {file.recordsExtracted} registro(s)
                    </p>
                  </div>
                  <span className="shrink-0 rounded-md bg-stone px-2 py-0.5 font-mono font-semibold text-ink">
                    {file.format}
                  </span>
                </li>
              ))}
            </ul>

            <div className="space-y-2.5 border-t border-rule/75 pt-4">
              <Button
                type="button"
                variant="primary"
                size="compact"
                disabled={!readyToConsolidate}
                onClick={() => {
                  const res = consolidateImportBatch(clinic.id, activeBatch.id);
                  setFeedback(res.message);
                }}
                className="w-full"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                {activeBatch.status === "consolidado"
                  ? "Lote já consolidado"
                  : blockingRemaining > 0
                    ? `Resolva ${blockingRemaining} flag(s) bloqueante(s)`
                    : "Consolidar cadastros e grade"}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="compact"
                onClick={() => supportDialogRef.current?.showModal()}
                className="w-full"
              >
                <HelpCircle className="h-4 w-4" aria-hidden="true" />
                Preciso de assistência humana
              </Button>

              {activeBatch.humanSupportRequestedAt ? (
                <p className="text-center text-[0.6875rem] text-primary">
                  Solicitação de suporte registrada (sem anexos clínicos).
                </p>
              ) : null}
            </div>
          </section>

          {/* Traceable flags resolution checklist */}
          <section className="space-y-4 rounded-[28px] border border-rule/80 bg-surface p-6 shadow-subtle">
            <div className="flex items-center justify-between gap-2 border-b border-rule/75 pb-3">
              <div>
                <h2 className="text-base font-semibold text-ink">
                  Pendências de extração (flags rastreáveis)
                </h2>
                <p className="text-xs text-secondary">
                  Resolva por perguntas guiadas (Q&A) ou edição manual antes de
                  consolidar.
                </p>
              </div>
              <span className="tabular-nums rounded-full bg-stone px-3 py-1 text-xs font-semibold text-ink">
                {blockingRemaining} bloqueante(s)
              </span>
            </div>

            <ul className="space-y-4">
              {activeBatch.flags.map((flag) => (
                <li
                  key={flag.id}
                  className={`rounded-2xl border p-4 ${
                    flag.resolved
                      ? "border-success/30 bg-stage-base/40"
                      : flag.severity === "bloqueante"
                        ? "border-warning/35 bg-[#FDF8EE]"
                        : "border-rule bg-canvas"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[0.6875rem] font-semibold uppercase">
                    <span className="inline-flex items-center gap-1.5">
                      {flag.resolved ? (
                        <CheckCircle2
                          className="h-3.5 w-3.5 text-success"
                          aria-hidden="true"
                        />
                      ) : (
                        <AlertTriangle
                          className="h-3.5 w-3.5 text-warning"
                          aria-hidden="true"
                        />
                      )}
                      {flag.resolved
                        ? "Resolvida"
                        : flag.severity === "bloqueante"
                          ? "Bloqueante"
                          : "Aviso"}
                    </span>
                    <span className="font-mono text-secondary">
                      Origem: {flag.sourceFile}
                    </span>
                  </div>

                  <p className="mt-2 text-sm font-semibold text-ink">
                    {flag.entityLabel} · {flag.field}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-secondary">
                    {flag.question}
                  </p>

                  {flag.resolved ? (
                    <p className="mt-2.5 text-xs font-medium text-primary">
                      Valor confirmado: <strong>{flag.resolvedValue}</strong>
                    </p>
                  ) : (
                    <div className="mt-3 space-y-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        {flag.options.map((option) => (
                          <button
                            key={option}
                            type="button"
                            onClick={() =>
                              resolveImportFlag(
                                clinic.id,
                                activeBatch.id,
                                flag.id,
                                option
                              )
                            }
                            className="rounded-full border border-primary/35 bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-stage-base cursor-pointer"
                          >
                            {option}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={manualFlagValues[flag.id] ?? ""}
                          onChange={(e) =>
                            setManualFlagValues((prev) => ({
                              ...prev,
                              [flag.id]: e.target.value,
                            }))
                          }
                          placeholder="Ou digite o valor manualmente..."
                          aria-label={`Valor manual para ${flag.field}`}
                          className="min-h-[36px] flex-1 rounded-xl border border-control-border/70 bg-surface px-3 text-xs text-ink"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const val = (manualFlagValues[flag.id] ?? "").trim();
                            if (!val) return;
                            resolveImportFlag(
                              clinic.id,
                              activeBatch.id,
                              flag.id,
                              val
                            );
                          }}
                          className="min-h-[36px] rounded-xl bg-primary px-3 text-xs font-semibold text-canvas hover:bg-primary-hover cursor-pointer"
                        >
                          Aplicar
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : null}

      {/* Native <dialog> Human Assistance Escalation (Jornada §5.2 — minimal metadata only) */}
      <dialog
        ref={supportDialogRef}
        aria-label="Solicitar assistência humana na importação"
        className="workspace-modal-dialog"
        onClick={(e) => {
          if (e.target === supportDialogRef.current) {
            supportDialogRef.current?.close();
          }
        }}
      >
        <div className="space-y-4 p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Preciso de assistência humana
              </h2>
              <p className="mt-1 text-xs text-secondary">
                Último recurso quando a extração assistida não resolve as
                ambiguidades.
              </p>
            </div>
            <button
              type="button"
              onClick={() => supportDialogRef.current?.close()}
              aria-label="Fechar modal"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-secondary hover:bg-stone cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-start gap-2.5 rounded-2xl border border-primary/25 bg-stage-base/55 p-3.5 text-xs text-ink">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <p className="leading-relaxed">
              <strong>Encaminhamento mínimo de segurança:</strong> apenas o ID
              da clínica ({clinic.id}), o ID do lote ({activeBatch?.id}) e sua
              observação são registrados.{" "}
              <strong>
                Nenhum documento clínico ou nome de paciente é anexado
                automaticamente.
              </strong>
            </p>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-ink">
              Resumo breve da dificuldade (opcional)
            </span>
            <textarea
              rows={3}
              value={supportNote}
              onChange={(e) => setSupportNote(e.target.value)}
              placeholder="Ex.: Planilha com células mescladas que dificultam identificar turnos."
              className="w-full rounded-xl border border-control-border bg-canvas p-3 text-sm text-ink"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="compact"
              onClick={() => supportDialogRef.current?.close()}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="primary"
              size="compact"
              onClick={() => {
                if (!activeBatch) return;
                const res = requestHumanImportSupport(
                  clinic.id,
                  activeBatch.id,
                  supportNote
                );
                setFeedback(res.message);
                setSupportNote("");
                supportDialogRef.current?.close();
              }}
            >
              Registrar solicitação
            </Button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
