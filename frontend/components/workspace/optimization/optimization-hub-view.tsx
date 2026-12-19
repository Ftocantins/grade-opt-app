"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Plus, Sparkles, X } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { useWorkspace } from "@/lib/workspace/store";
import { validateProposalApproval } from "@/lib/workspace/validator";
import type { Clinic } from "@/lib/workspace/types";

export function OptimizationHubView({ clinic }: { clinic: Clinic }) {
  const {
    activeRole,
    managerHasHighImpactDelegation,
    approveProposal,
    rejectProposal,
  } = useWorkspace();
  const [feedback, setFeedback] = useState<string | null>(null);

  const pendingProposals = clinic.proposals.filter(
    (p) => p.status === "pending" || p.status === "awaiting_manager"
  );

  return (
    <div className="space-y-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-[0.06em] text-primary uppercase">
            Motor matemático (OR-Tools CP-SAT · simulação)
          </p>
          <h1 className="type-heading-sm mt-1 text-ink">
            Otimização e propostas
          </h1>
          <p className="mt-1 text-sm text-secondary">
            Separação explícita entre estado do job, status matemático do solver
            e estado da grade publicada ({clinic.scheduleVersion.version}).
          </p>
        </div>
        <ButtonLink
          href={`/app/${clinic.id}/patients/new`}
          variant="primary"
          size="compact"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nova admissão otimizada
        </ButtonLink>
      </header>

      {feedback ? (
        <div
          role="status"
          className="rounded-2xl border border-primary/25 bg-stage-base/60 px-4 py-3 text-xs font-medium text-ink"
        >
          {feedback}
        </div>
      ) : null}

      {/* Active proposals */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-ink">
          Propostas aguardando decisão ({pendingProposals.length})
        </h2>

        {pendingProposals.length === 0 ? (
          <div className="rounded-[24px] border border-rule/80 bg-surface p-6 text-sm text-secondary">
            Nenhuma proposta em revisão no momento. Inicie uma admissão em{" "}
            <Link
              href={`/app/${clinic.id}/patients/new`}
              className="font-medium text-primary underline underline-offset-4"
            >
              + Novo paciente
            </Link>{" "}
            para gerar novos cenários.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {pendingProposals.map((prop) => {
              const auth = validateProposalApproval(prop, {
                role: activeRole,
                managerHasHighImpactDelegation,
              });
              const focusApt = prop.targetAppointmentIds[0] ?? "";
              return (
                <article
                  key={prop.id}
                  className="flex flex-col justify-between rounded-[24px] border border-primary/25 bg-surface p-5 shadow-subtle"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-[0.6875rem] font-semibold uppercase">
                      <span className="inline-flex items-center gap-1 rounded-full bg-stage-base px-2.5 py-0.5 text-primary">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        Impacto {prop.impact}
                      </span>
                      <span className="rounded-full bg-stone px-2.5 py-0.5 text-secondary">
                        {prop.status === "awaiting_manager"
                          ? "Aguardando Gestor"
                          : "Em revisão"}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-ink">
                      {prop.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-secondary">
                      {prop.summary} {prop.rationale}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-rule/75 pt-4">
                    <Button
                      type="button"
                      variant="primary"
                      size="compact"
                      onClick={() => {
                        const res = approveProposal(clinic.id, prop.id);
                        setFeedback(res.message);
                      }}
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      {auth.canPublishDirectly
                        ? "Confirmar e publicar"
                        : "Solicitar aprovação do Gestor"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="compact"
                      onClick={() => {
                        const res = rejectProposal(clinic.id, prop.id);
                        setFeedback(res.message);
                      }}
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                      Rejeitar
                    </Button>
                    <Link
                      href={`/app/${clinic.id}/schedule?focus=${focusApt}`}
                      className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                    >
                      Ver na agenda
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Runs history table */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-ink">
          Histórico de execuções do motor ({clinic.optimizationRuns.length})
        </h2>

        {clinic.optimizationRuns.length === 0 ? (
          <div className="rounded-[24px] border border-rule/80 bg-surface p-6 text-sm text-secondary">
            Nenhuma execução registrada nesta clínica ainda.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-[24px] border border-rule/80 bg-surface shadow-subtle">
            <table className="w-full min-w-[700px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-rule/80 bg-stone/55 font-semibold tracking-[0.04em] text-secondary uppercase">
                  <th className="px-4 py-3">Paciente</th>
                  <th className="px-4 py-3">Job</th>
                  <th className="px-4 py-3">Status matemático</th>
                  <th className="px-4 py-3">Domínio / Agenda</th>
                  <th className="px-4 py-3">Resumo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule/70">
                {clinic.optimizationRuns.map((run) => (
                  <tr key={run.id}>
                    <td className="px-4 py-3.5 font-semibold text-ink">
                      {run.patientName}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-full bg-stone px-2 py-0.5 font-medium text-ink">
                        {run.jobStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono font-semibold ${
                          run.solverStatus === "OPTIMAL"
                            ? "bg-stage-base text-primary"
                            : run.solverStatus === "FEASIBLE"
                              ? "bg-soft-blue/70 text-ink"
                              : "bg-warning/15 text-warning"
                        }`}
                      >
                        {run.solverStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-secondary">
                      <span className="font-mono text-ink">
                        {run.domainStatus}
                      </span>{" "}
                      · {run.scheduleState}
                    </td>
                    <td className="px-4 py-3.5 text-secondary">{run.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
