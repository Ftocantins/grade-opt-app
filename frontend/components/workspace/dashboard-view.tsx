"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  FileUp,
  Plus,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import {
  computeClinicMetrics,
  computeSpecialtyBreakdown,
} from "@/lib/workspace/metrics";
import { useWorkspace } from "@/lib/workspace/store";
import {
  DAY_LABELS,
  type Clinic,
  type SpecialtyTint,
} from "@/lib/workspace/types";

function barFillClass(tint: string): string {
  switch (tint as SpecialtyTint) {
    case "honeydew":
      return "bg-[#8FA948]";
    case "soft-blue":
      return "bg-[#4A8FE0]";
    case "lavender":
      return "bg-[#7F64D4]";
    case "apricot":
      return "bg-[#CF8638]";
    case "sage":
      return "bg-[#2C7C66]";
    default:
      return "bg-primary";
  }
}

export function DashboardView({ clinic }: { clinic: Clinic }) {
  const { activeRole, resolvePendingIssue } = useWorkspace();
  const metrics = computeClinicMetrics(clinic);
  const breakdown = computeSpecialtyBreakdown(clinic);
  const openIssues = clinic.pendingIssues.filter((i) => !i.resolved);
  const isEmptyClinic =
    metrics.activeProfessionals === 0 && metrics.activePatients === 0;

  const operatingDaysText = clinic.operatingDays
    .map((d) => DAY_LABELS[d])
    .join(", ");
  const shiftsText = clinic.operatingShifts
    .map(
      (s) =>
        `${String(s.startHour).padStart(2, "0")}h–${String(s.endHour).padStart(2, "0")}h`
    )
    .join(" · ");

  if (isEmptyClinic) {
    return (
      <div className="space-y-8">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-[0.06em] text-primary uppercase">
              Configuração inicial concluída · {clinic.scheduleVersion.version}
            </p>
            <h1 className="type-heading-sm mt-1 text-ink">
              Boas-vindas à {clinic.name}
            </h1>
            <p className="mt-1.5 text-sm text-secondary">
              Funcionamento configurado: <strong className="text-ink">{operatingDaysText}</strong> ({shiftsText}) · Fuso {clinic.timezone}.
            </p>
          </div>
          <ButtonLink href={`/app/${clinic.id}/schedule`} variant="outline" size="compact">
            Abrir agenda vazia
          </ButtonLink>
        </header>

        <section
          aria-label="Próximos passos recomendados"
          className="product-atmosphere-soft rounded-[32px] p-6 sm:p-8"
        >
          <div className="max-w-2xl">
            <h2 className="type-editorial text-ink">
              Sua estrutura base está pronta.
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-ink/80 sm:text-base">
              Como previsto no onboarding simplificado, agora você pode organizar
              os cadastros no ritmo da equipe — começando por importação de
              arquivos ou inclusão manual.
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              href={`/app/${clinic.id}/import`}
              className="flex flex-col justify-between rounded-[24px] border border-surface bg-surface p-5 shadow-subtle transition-colors hover:border-primary/40"
            >
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-stage-base text-primary">
                  <FileUp className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-ink">
                  Importar arquivos
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-secondary">
                  CSV, XLSX, PDF ou DOCX com revisão de pendências (previsto na
                  etapa 4).
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-primary">
                Ver módulo <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>

            <Link
              href={`/app/${clinic.id}/professionals`}
              className="flex flex-col justify-between rounded-[24px] border border-surface bg-surface p-5 shadow-subtle transition-colors hover:border-primary/40"
            >
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-stage-base text-primary">
                  <UserCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-ink">
                  Cadastrar profissionais
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-secondary">
                  Defina especialidades, carga contratada e grade de
                  disponibilidade (etapa 3).
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-primary">
                Ver módulo <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>

            <Link
              href={`/app/${clinic.id}/patients`}
              className="flex flex-col justify-between rounded-[24px] border border-surface bg-surface p-5 shadow-subtle transition-colors hover:border-primary/40"
            >
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-stage-base text-primary">
                  <Users className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-ink">
                  Cadastrar pacientes
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-secondary">
                  Entrada por formulário ou texto com avaliação de encaixe
                  (etapa 3).
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-primary">
                Ver módulo <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>

            <Link
              href={`/app/${clinic.id}/schedule`}
              className="flex flex-col justify-between rounded-[24px] border border-surface bg-surface p-5 shadow-subtle transition-colors hover:border-primary/40"
            >
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-stage-base text-primary">
                  <Calendar className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-ink">
                  Visualizar agenda
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-secondary">
                  Confira a matriz de horários configurada ({operatingDaysText}).
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-primary">
                Abrir grade <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          </div>
        </section>

        <section className="rounded-[24px] border border-rule/80 bg-surface p-6">
          <h2 className="text-sm font-semibold text-ink">
            Indicadores operacionais
          </h2>
          <p className="mt-1 text-xs text-secondary">
            Sem base calculável de ocupação ou horas vagas até que profissionais
            e disponibilidades sejam cadastrados.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl bg-stone/60 p-3.5">
              <p className="text-xs text-secondary">Profissionais ativos</p>
              <p className="tabular-nums mt-1 text-2xl font-medium text-ink">0</p>
            </div>
            <div className="rounded-xl bg-stone/60 p-3.5">
              <p className="text-xs text-secondary">Pacientes ativos</p>
              <p className="tabular-nums mt-1 text-2xl font-medium text-ink">0</p>
            </div>
            <div className="rounded-xl bg-stone/60 p-3.5">
              <p className="text-xs text-secondary">Ocupação planejada</p>
              <p className="mt-1 text-sm font-medium text-secondary">
                {metrics.plannedOccupancyLabel}
              </p>
            </div>
            <div className="rounded-xl bg-stone/60 p-3.5">
              <p className="text-xs text-secondary">Pendências</p>
              <p className="tabular-nums mt-1 text-2xl font-medium text-ink">0</p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-stage-base px-2.5 py-0.5 font-semibold text-primary">
              Agenda {clinic.scheduleVersion.version} vigente
            </span>
            <span className="text-secondary">
              Visão {activeRole === "gestor" ? "Gestor" : "Gerente / Coordenação"} ·
              Semana demonstrativa (dados sintéticos)
            </span>
          </div>
          <h1 className="type-heading-sm mt-2 text-ink">
            Visão operacional · {clinic.name}
          </h1>
          <p className="mt-1 text-sm text-secondary">
            Funcionamento: {operatingDaysText} ({shiftsText}) · Indicadores
            planejados separados de realização efetiva.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <ButtonLink
            href={`/app/${clinic.id}/schedule?new=1`}
            variant="primary"
            size="compact"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Novo paciente / manual
          </ButtonLink>
          <ButtonLink
            href={`/app/${clinic.id}/schedule`}
            variant="outline"
            size="compact"
          >
            <Calendar className="h-4 w-4" aria-hidden="true" />
            Abrir agenda semanal
          </ButtonLink>
        </div>
      </header>

      {/* KPI Strip (Jornada §7.1: explicit definitions & denominators) */}
      <section
        aria-label="Indicadores planejados da semana"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <article className="rounded-[24px] border border-rule/80 bg-surface p-5 shadow-subtle">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>Horas vagas planejadas</span>
            <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <p className="tabular-nums mt-3 text-3xl font-medium text-ink">
            {metrics.vacantHoursPerWeek} h
          </p>
          <p className="mt-1.5 text-xs text-secondary">
            De {metrics.availableHoursPerWeek} h disponíveis na semana
          </p>
        </article>

        <article className="rounded-[24px] border border-rule/80 bg-surface p-5 shadow-subtle">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>Profissionais ativos</span>
            <UserCheck className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <p className="tabular-nums mt-3 text-3xl font-medium text-ink">
            {metrics.activeProfessionals}
          </p>
          <p className="mt-1.5 text-xs text-secondary">
            {metrics.contractedHoursPerWeek} h/sem contratadas ·{" "}
            {metrics.activePatients} pacientes ativos
          </p>
        </article>

        <article className="rounded-[24px] border border-rule/80 bg-surface p-5 shadow-subtle">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>Ocupação planejada</span>
            <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <p className="tabular-nums mt-3 text-3xl font-medium text-primary">
            {metrics.plannedOccupancyLabel}
          </p>
          <p className="mt-1.5 text-xs text-secondary">
            {metrics.scheduledHoursPerWeek} h agendadas ÷{" "}
            {metrics.availableHoursPerWeek} h disponíveis
          </p>
        </article>

        <article className="rounded-[24px] border border-rule/80 bg-surface p-5 shadow-subtle">
          <div className="flex items-center justify-between text-xs text-secondary">
            <span>Pendências abertas</span>
            <AlertTriangle
              className={`h-4 w-4 ${
                metrics.activeConflictsCount > 0
                  ? "text-error"
                  : "text-warning"
              }`}
              aria-hidden="true"
            />
          </div>
          <p className="tabular-nums mt-3 text-3xl font-medium text-ink">
            {metrics.openIssuesCount}
          </p>
          <p className="mt-1.5 text-xs text-secondary">
            {metrics.activeConflictsCount} conflito(s) ·{" "}
            {metrics.pendingProposalsCount} proposta(s) em revisão
          </p>
        </article>
      </section>

      {/* Main split: Pendências queue + Specialty capacity */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        {/* Pending items & approvals queue */}
        <section
          aria-labelledby="pendencias-heading"
          className="rounded-[28px] border border-rule/80 bg-surface p-6 shadow-subtle"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule/75 pb-4">
            <div>
              <h2 id="pendencias-heading" className="text-lg font-semibold text-ink">
                Pendências e aprovações
              </h2>
              <p className="mt-0.5 text-xs text-secondary">
                Conflitos, propostas do motor e flags de dados priorizados para
                revisão.
              </p>
            </div>
            <span className="tabular-nums rounded-full bg-stone px-3 py-1 text-xs font-semibold text-ink">
              {openIssues.length} aberta(s)
            </span>
          </div>

          {openIssues.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <CheckCircle2
                className="h-8 w-8 text-success"
                aria-hidden="true"
              />
              <p className="mt-3 text-sm font-medium text-ink">
                Nenhuma pendência aberta
              </p>
              <p className="mt-1 text-xs text-secondary">
                A grade semanal {clinic.scheduleVersion.version} está sem
                conflitos ou propostas aguardando revisão.
              </p>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {openIssues.map((issue) => (
                <li
                  key={issue.id}
                  className={`rounded-2xl border p-4 ${
                    issue.type === "conflict"
                      ? "border-error/30 bg-[#FDF6F5]"
                      : issue.type === "proposal" ||
                          issue.type === "approval_request"
                        ? "border-primary/25 bg-stage-base/45"
                        : "border-rule bg-canvas"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-[0.6875rem] font-semibold uppercase tracking-[0.04em]">
                      <span
                        className={`rounded-full px-2 py-0.5 ${
                          issue.priority === "alta"
                            ? "bg-error/15 text-error"
                            : issue.priority === "media"
                              ? "bg-warning/15 text-warning"
                              : "bg-stone text-secondary"
                        }`}
                      >
                        Prioridade {issue.priority}
                      </span>
                      <span className="rounded-full bg-surface px-2 py-0.5 text-secondary">
                        {issue.origin}
                      </span>
                    </div>

                    {issue.type === "import_flag" ? (
                      <button
                        type="button"
                        onClick={() => resolvePendingIssue(clinic.id, issue.id)}
                        className="text-xs font-medium text-primary underline underline-offset-4 hover:text-primary-hover cursor-pointer"
                      >
                        Marcar revisado
                      </button>
                    ) : null}
                  </div>

                  <p className="mt-2.5 text-sm font-semibold text-ink">
                    {issue.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-secondary">
                    {issue.description}
                  </p>

                  <div className="mt-3">
                    <Link
                      href={issue.targetPath}
                      className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-primary underline underline-offset-4 hover:text-primary-hover"
                    >
                      {issue.type === "conflict"
                        ? "Resolver na agenda"
                        : issue.type === "import_flag"
                          ? "Ver módulo de importação"
                          : "Revisar proposta na agenda"}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Specialty capacity breakdown */}
        <section
          aria-labelledby="capacidade-heading"
          className="flex flex-col justify-between rounded-[28px] border border-rule/80 bg-surface p-6 shadow-subtle"
        >
          <div>
            <div className="border-b border-rule/75 pb-4">
              <h2 id="capacidade-heading" className="text-lg font-semibold text-ink">
                Capacidade por especialidade
              </h2>
              <p className="mt-0.5 text-xs text-secondary">
                Horas agendadas em relação à disponibilidade semanal (base 0 h).
              </p>
            </div>

            <ul className="mt-5 space-y-4">
              {breakdown.map((row) => {
                const pct =
                  row.availableHours > 0
                    ? Math.min(
                        100,
                        Math.round((row.scheduledHours / row.availableHours) * 100)
                      )
                    : 0;
                return (
                  <li key={row.specialtyId} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <Link
                        href={`/app/${clinic.id}/schedule?view=especialidade&entity=${row.specialtyId}`}
                        className="font-semibold text-ink hover:text-primary hover:underline"
                      >
                        {row.specialtyName}
                      </Link>
                      <span className="tabular-nums text-secondary">
                        {row.scheduledHours} h / {row.availableHours} h ·{" "}
                        <strong className="text-ink">{row.vacantHours} h vagas</strong>
                      </span>
                    </div>
                    <div
                      className="h-3 w-full overflow-hidden rounded-full bg-stone"
                      role="img"
                      aria-label={`${row.specialtyName}: ${row.scheduledHours} horas agendadas de ${row.availableHours} disponíveis`}
                    >
                      <div
                        className={`h-full rounded-full transition-[width] duration-200 ${barFillClass(
                          row.tint
                        )}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="mt-6 rounded-2xl bg-stone/70 p-4 text-xs text-secondary">
            <div className="flex items-center gap-2 font-semibold text-ink">
              <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Última atualização · {clinic.scheduleVersion.version}</span>
            </div>
            <p className="mt-1 leading-relaxed">
              {clinic.scheduleVersion.summary}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
