"use client";

import { useId, useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, Calculator, Info, RotateCcw } from "lucide-react";
import {
  evaluateSavings,
  formatCurrencyBRL,
  formatHoursPtBR,
  type SavingsRawInput,
} from "@/lib/savings";
import { Button, ButtonLink } from "@/components/ui/button";

interface SavingsCalculatorProps {
  variant?: "embedded" | "full";
}

const EMPTY_INPUT: SavingsRawInput = {
  currentHours: "",
  scenarioHours: "",
  hourCost: "",
  monthlyCosts: "",
};

const SYNTHETIC_EXAMPLE: SavingsRawInput = {
  currentHours: "40",
  scenarioHours: "30",
  hourCost: "50",
  monthlyCosts: "",
};

export function SavingsCalculator({
  variant = "embedded",
}: SavingsCalculatorProps) {
  const includeMonthlyCosts = variant === "full";
  const baseId = useId();
  const [inputs, setInputs] = useState<SavingsRawInput>(EMPTY_INPUT);
  const [hasSubmitted, setHasSubmitted] = useState(false);

  const evaluation = evaluateSavings(inputs, { includeMonthlyCosts });
  const showErrors = hasSubmitted && evaluation.status === "invalid";
  const validResult = evaluation.status === "valid" ? evaluation.result : null;

  const updateField = (field: keyof SavingsRawInput, value: string) => {
    setInputs((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setHasSubmitted(true);
  };

  const handleLoadExample = () => {
    setInputs({
      ...SYNTHETIC_EXAMPLE,
      monthlyCosts: "",
    });
    setHasSubmitted(true);
  };

  const handleReset = () => {
    setInputs(EMPTY_INPUT);
    setHasSubmitted(false);
  };

  // Bar widths anchored at zero baseline
  const maxHours = validResult
    ? Math.max(validResult.currentHours, validResult.scenarioHours, 1)
    : 1;
  const currentBarPercent = validResult
    ? Math.round((validResult.currentHours / maxHours) * 100)
    : 0;
  const scenarioBarPercent = validResult
    ? Math.round((validResult.scenarioHours / maxHours) * 100)
    : 0;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:gap-8">
      {/* Left: Inputs form */}
      <form
        noValidate
        onSubmit={handleSubmit}
        aria-label="Simulador de economia administrativa"
        className="flex flex-col justify-between rounded-[32px] border border-rule/80 bg-surface p-6 shadow-subtle sm:p-8"
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.05em] text-primary uppercase">
              <Calculator className="h-4 w-4" aria-hidden="true" />
              Simulação local · sem cadastro
            </span>
            <button
              type="button"
              onClick={handleLoadExample}
              className="text-xs font-medium text-primary underline underline-offset-4 hover:text-primary-hover cursor-pointer"
            >
              Preencher exemplo ilustrativo
            </button>
          </div>

          {/* Field 1: currentHours */}
          <div>
            <label
              htmlFor={`${baseId}-current`}
              className="block text-sm font-medium text-ink"
            >
              Horas mensais dedicadas à gestão de agendas
            </label>
            <p
              id={`${baseId}-current-hint`}
              className="mt-1 text-xs text-secondary"
            >
              Total estimado hoje em h/mês (ex.: 40).
            </p>
            <input
              id={`${baseId}-current`}
              name="currentHours"
              type="text"
              inputMode="decimal"
              value={inputs.currentHours}
              onChange={(e) => updateField("currentHours", e.target.value)}
              placeholder="Ex.: 40"
              aria-invalid={
                showErrors && Boolean(evaluation.errors.currentHours)
              }
              aria-describedby={
                showErrors && evaluation.errors.currentHours
                  ? `${baseId}-current-hint ${baseId}-current-error`
                  : `${baseId}-current-hint`
              }
              className="mt-2 min-h-[48px] w-full rounded-[14px] border border-control-border bg-canvas px-4 text-base text-ink tabular-nums placeholder:text-secondary/60 focus:border-primary"
            />
            {showErrors && evaluation.errors.currentHours ? (
              <p
                id={`${baseId}-current-error`}
                className="mt-1.5 text-xs font-medium text-error"
              >
                {evaluation.errors.currentHours}
              </p>
            ) : null}
          </div>

          {/* Field 2: scenarioHours */}
          <div>
            <label
              htmlFor={`${baseId}-scenario`}
              className="block text-sm font-medium text-ink"
            >
              Horas mensais em um cenário alternativo
            </label>
            <p
              id={`${baseId}-scenario-hint`}
              className="mt-1 text-xs text-secondary"
            >
              Hipótese informada por você, menor ou igual às horas atuais (ex.:
              30).
            </p>
            <input
              id={`${baseId}-scenario`}
              name="scenarioHours"
              type="text"
              inputMode="decimal"
              value={inputs.scenarioHours}
              onChange={(e) => updateField("scenarioHours", e.target.value)}
              placeholder="Ex.: 30"
              aria-invalid={
                showErrors && Boolean(evaluation.errors.scenarioHours)
              }
              aria-describedby={
                showErrors && evaluation.errors.scenarioHours
                  ? `${baseId}-scenario-hint ${baseId}-scenario-error`
                  : `${baseId}-scenario-hint`
              }
              className="mt-2 min-h-[48px] w-full rounded-[14px] border border-control-border bg-canvas px-4 text-base text-ink tabular-nums placeholder:text-secondary/60 focus:border-primary"
            />
            {showErrors && evaluation.errors.scenarioHours ? (
              <p
                id={`${baseId}-scenario-error`}
                className="mt-1.5 text-xs font-medium text-error"
              >
                {evaluation.errors.scenarioHours}
              </p>
            ) : null}
          </div>

          {/* Field 3: hourCost */}
          <div>
            <label
              htmlFor={`${baseId}-cost`}
              className="block text-sm font-medium text-ink"
            >
              Custo administrativo por hora (R$)
            </label>
            <p
              id={`${baseId}-cost-hint`}
              className="mt-1 text-xs text-secondary"
            >
              Custo estimado da hora de coordenação/gestão, distinto do valor da
              sessão clínica (ex.: 50).
            </p>
            <input
              id={`${baseId}-cost`}
              name="hourCost"
              type="text"
              inputMode="decimal"
              value={inputs.hourCost}
              onChange={(e) => updateField("hourCost", e.target.value)}
              placeholder="Ex.: 50"
              aria-invalid={showErrors && Boolean(evaluation.errors.hourCost)}
              aria-describedby={
                showErrors && evaluation.errors.hourCost
                  ? `${baseId}-cost-hint ${baseId}-cost-error`
                  : `${baseId}-cost-hint`
              }
              className="mt-2 min-h-[48px] w-full rounded-[14px] border border-control-border bg-canvas px-4 text-base text-ink tabular-nums placeholder:text-secondary/60 focus:border-primary"
            />
            {showErrors && evaluation.errors.hourCost ? (
              <p
                id={`${baseId}-cost-error`}
                className="mt-1.5 text-xs font-medium text-error"
              >
                {evaluation.errors.hourCost}
              </p>
            ) : null}
          </div>

          {/* Field 4: Optional monthlyCosts (full calculator page only) */}
          {includeMonthlyCosts ? (
            <div>
              <label
                htmlFor={`${baseId}-monthly-costs`}
                className="block text-sm font-medium text-ink"
              >
                Custos mensais de uso considerados (R$) — opcional
              </label>
              <p
                id={`${baseId}-monthly-costs-hint`}
                className="mt-1 text-xs text-secondary"
              >
                Informe apenas se quiser simular resultado líquido; não
                presumimos preço de plano.
              </p>
              <input
                id={`${baseId}-monthly-costs`}
                name="monthlyCosts"
                type="text"
                inputMode="decimal"
                value={inputs.monthlyCosts ?? ""}
                onChange={(e) => updateField("monthlyCosts", e.target.value)}
                placeholder="Deixe em branco para ver apenas a estimativa bruta"
                aria-invalid={
                  showErrors && Boolean(evaluation.errors.monthlyCosts)
                }
                aria-describedby={
                  showErrors && evaluation.errors.monthlyCosts
                    ? `${baseId}-monthly-costs-hint ${baseId}-monthly-costs-error`
                    : `${baseId}-monthly-costs-hint`
                }
                className="mt-2 min-h-[48px] w-full rounded-[14px] border border-control-border bg-canvas px-4 text-base text-ink tabular-nums placeholder:text-secondary/60 focus:border-primary"
              />
              {showErrors && evaluation.errors.monthlyCosts ? (
                <p
                  id={`${baseId}-monthly-costs-error`}
                  className="mt-1.5 text-xs font-medium text-error"
                >
                  {evaluation.errors.monthlyCosts}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3 pt-2">
          <Button type="submit" variant="primary" size="md">
            Calcular cenário
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="md"
            onClick={handleReset}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Limpar
          </Button>
        </div>
      </form>

      {/* Right: Results & zero-baseline bar chart */}
      <div className="product-atmosphere-soft flex flex-col justify-between rounded-[32px] p-6 sm:p-8">
        <div
          aria-live="polite"
          aria-atomic="true"
          className="flex h-full flex-col justify-between rounded-[24px] border border-surface bg-surface/95 p-6 shadow-floating sm:p-7"
        >
          {validResult ? (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold tracking-[0.05em] text-primary uppercase">
                  Resultado da simulação hipotética
                </p>

                <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <p className="text-sm text-secondary">
                      Horas administrativas potencialmente liberadas por mês
                    </p>
                    <p className="type-result-number mt-1 text-ink">
                      {formatHoursPtBR(validResult.freedHours)}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-secondary">
                      Estimativa bruta mensal
                    </p>
                    <p className="type-result-number mt-1 text-primary">
                      {formatCurrencyBRL(validResult.grossMonthlySavings)}
                    </p>
                  </div>
                </div>

                {validResult.netMonthlyResult !== null ? (
                  <div
                    className={`mt-5 rounded-[16px] border p-4 ${
                      validResult.isNetNegative
                        ? "border-error/30 bg-[#FDF3F2]"
                        : "border-primary/25 bg-stage-base/65"
                    }`}
                  >
                    <p className="text-xs font-semibold tracking-[0.04em] text-secondary uppercase">
                      Resultado líquido estimado (descontando custos informados)
                    </p>
                    <p
                      className={`tabular-nums mt-1 text-2xl font-semibold ${
                        validResult.isNetNegative ? "text-error" : "text-ink"
                      }`}
                    >
                      {formatCurrencyBRL(validResult.netMonthlyResult)}/mês
                    </p>
                    {validResult.isNetNegative ? (
                      <p className="mt-1.5 text-xs leading-relaxed text-ink">
                        Neste cenário, os custos mensais informados (
                        {formatCurrencyBRL(validResult.monthlyCosts ?? 0)})
                        superam a estimativa bruta administrativa (
                        {formatCurrencyBRL(validResult.grossMonthlySavings)}).
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>

              {/* Zero-baseline bar chart: Horário atual × Cenário informado */}
              <div className="space-y-3 border-t border-rule/75 pt-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-ink">
                    Horário atual × Cenário informado
                  </p>
                  <span className="text-xs text-secondary">Base 0 h/mês</span>
                </div>

                <div className="space-y-3" role="img" aria-label={`Comparação de horas administrativas por mês: horário atual ${formatHoursPtBR(validResult.currentHours)} e cenário informado ${formatHoursPtBR(validResult.scenarioHours)}.`}>
                  <div>
                    <div className="flex items-center justify-between text-xs font-medium text-ink">
                      <span>Horário atual</span>
                      <span className="tabular-nums">
                        {formatHoursPtBR(validResult.currentHours)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-3.5 w-full overflow-hidden rounded-full bg-stone">
                      <div
                        className="h-full rounded-full bg-ink/80 transition-[width] duration-300"
                        style={{ width: `${currentBarPercent}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs font-medium text-ink">
                      <span>Cenário informado</span>
                      <span className="tabular-nums">
                        {formatHoursPtBR(validResult.scenarioHours)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-3.5 w-full overflow-hidden rounded-full bg-stone">
                      <div
                        className="h-full rounded-full bg-primary transition-[width] duration-300"
                        style={{ width: `${scenarioBarPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-secondary">
                  Equivalente textual: de{" "}
                  <strong className="font-medium text-ink">
                    {formatHoursPtBR(validResult.currentHours)}
                  </strong>{" "}
                  para{" "}
                  <strong className="font-medium text-ink">
                    {formatHoursPtBR(validResult.scenarioHours)}
                  </strong>{" "}
                  (diferença de{" "}
                  <strong className="font-medium text-ink">
                    {formatHoursPtBR(validResult.freedHours)}
                  </strong>
                  ).
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-1 flex-col justify-center py-6">
              <p className="type-heading-sm text-ink">
                Informe os dados para simular
              </p>
              <p className="mt-3 max-w-md text-[0.96875rem] leading-relaxed text-secondary">
                Digite as horas mensais dedicadas à grade, um cenário
                alternativo e o custo administrativo por hora para visualizar a
                estimativa e o gráfico comparativo.
              </p>
              <p className="mt-4 text-xs leading-relaxed text-secondary">
                Nenhum dado pessoal ou clínico é solicitado. Todo o cálculo
                ocorre localmente no seu navegador.
              </p>
            </div>
          )}

          {/* Mandatory disclaimer + optional full calculator link */}
          <div className="mt-6 space-y-4 border-t border-rule/75 pt-4">
            <div className="flex items-start gap-2.5 text-xs leading-relaxed text-secondary">
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <p>
                Simulação ilustrativa baseada apenas nas premissas informadas.
                Horas administrativas liberadas não equivalem a vagas clínicas
                nem a receita de sessões, e não há economia garantida.
              </p>
            </div>

            {variant === "embedded" ? (
              <div>
                <ButtonLink href="/calculator" variant="outline" size="compact">
                  Abrir calculadora completa
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </ButtonLink>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
