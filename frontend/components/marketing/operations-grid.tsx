import {
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  AlertTriangle,
} from "lucide-react";

/**
 * S6 — Dados e operação ("Menos trabalho na organização dos dados").
 * Uses a single shared "Recursos planejados" indicator rather than repeating
 * badges on every card, and marks illustrative dashboard metrics explicitly.
 */
export function OperationsGrid() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium text-secondary">
          Capacidades desenhadas para reduzir retrabalho na migração e na rotina
          da coordenação.
        </p>
        <span className="rounded-full border border-control-border/40 bg-stage-base px-3.5 py-1 text-xs font-semibold tracking-[0.04em] text-primary uppercase">
          Recursos planejados
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {/* Card 1: Importação assistida */}
        <article className="flex flex-col justify-between rounded-[32px] border border-rule/80 bg-surface p-6 shadow-subtle md:p-7">
          <div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] bg-stage-base text-primary">
              <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-5 text-[1.25rem] font-medium leading-[1.3] text-ink">
              Importação assistida
            </h3>
            <p className="mt-2.5 text-[0.96875rem] leading-[1.55] text-secondary">
              Aproveite arquivos CSV, XLSX, PDF e DOCX, revise os dados extraídos
              e resolva informações pendentes antes de consolidar a agenda.
            </p>
          </div>

          <div
            aria-label="Representação ilustrativa de importação assistida"
            className="mt-6 rounded-[20px] border border-rule/75 bg-stone/70 p-4"
          >
            <div className="flex flex-wrap gap-1.5 text-[0.6875rem] font-semibold text-ink">
              {["XLSX", "CSV", "PDF", "DOCX"].map((ext) => (
                <span
                  key={ext}
                  className="rounded-md border border-rule bg-surface px-2 py-0.5"
                >
                  {ext}
                </span>
              ))}
            </div>
            <div className="mt-3 flex items-start gap-2.5 rounded-[12px] border border-warning/25 bg-surface p-3">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                aria-hidden="true"
              />
              <div className="text-xs">
                <p className="font-semibold text-ink">
                  1 informação para revisar
                </p>
                <p className="mt-0.5 text-secondary">
                  Disponibilidade de quinta-feira não informada · revisão antes
                  de consolidar.
                </p>
              </div>
            </div>
          </div>
        </article>

        {/* Card 2: Cadastro flexível */}
        <article className="flex flex-col justify-between rounded-[32px] border border-rule/80 bg-surface p-6 shadow-subtle md:p-7">
          <div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] bg-stage-base text-primary">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-5 text-[1.25rem] font-medium leading-[1.3] text-ink">
              Cadastro flexível
            </h3>
            <p className="mt-2.5 text-[0.96875rem] leading-[1.55] text-secondary">
              Use um formulário ou texto para estruturar os dados do paciente;
              confira as informações antes de salvar e escolha alocação otimizada
              ou manual.
            </p>
          </div>

          <div
            aria-label="Representação ilustrativa de entrada por texto ou formulário"
            className="mt-6 rounded-[20px] border border-rule/75 bg-stone/70 p-4"
          >
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-[10px] border border-primary/35 bg-stage-base/75 p-2.5 font-medium text-ink">
                Texto estruturado
                <p className="mt-1 text-[0.6875rem] font-normal text-secondary">
                  Campos revisáveis
                </p>
              </div>
              <div className="rounded-[10px] border border-rule bg-surface p-2.5 font-medium text-ink">
                Formulário manual
                <p className="mt-1 text-[0.6875rem] font-normal text-secondary">
                  Grade de horários
                </p>
              </div>
            </div>
            <p className="mt-3 text-[0.75rem] text-secondary">
              Ambos convergem para a mesma ficha validada pelo backend.
            </p>
          </div>
        </article>

        {/* Card 3: Visão da operação */}
        <article className="flex flex-col justify-between rounded-[32px] border border-rule/80 bg-surface p-6 shadow-subtle md:p-7">
          <div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] bg-stage-base text-primary">
              <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-5 text-[1.25rem] font-medium leading-[1.3] text-ink">
              Visão da operação
            </h3>
            <p className="mt-2.5 text-[0.96875rem] leading-[1.55] text-secondary">
              Acompanhe horas vagas planejadas, cargas dos profissionais e
              pendências em um painel organizado, sem misturar planejamento com
              realização.
            </p>
          </div>

          <div
            aria-label="Representação ilustrativa de indicadores operacionais"
            className="mt-6 rounded-[20px] border border-rule/75 bg-stone/70 p-4"
          >
            <div className="flex items-center justify-between text-[0.6875rem] text-secondary">
              <span>Semana demonstrativa</span>
              <span className="font-medium text-primary">Exemplo fictício</span>
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-2">
              <div className="rounded-[10px] bg-surface p-2.5 text-center">
                <dt className="text-[0.6875rem] text-secondary">Horas vagas</dt>
                <dd className="tabular-nums mt-0.5 text-base font-semibold text-ink">
                  6 h
                </dd>
              </div>
              <div className="rounded-[10px] bg-surface p-2.5 text-center">
                <dt className="text-[0.6875rem] text-secondary">Equipe</dt>
                <dd className="tabular-nums mt-0.5 text-base font-semibold text-ink">
                  3 prof.
                </dd>
              </div>
              <div className="rounded-[10px] bg-surface p-2.5 text-center">
                <dt className="text-[0.6875rem] text-secondary">Pendências</dt>
                <dd className="tabular-nums mt-0.5 text-base font-semibold text-warning">
                  2
                </dd>
              </div>
            </dl>
          </div>
        </article>
      </div>
    </div>
  );
}
