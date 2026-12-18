import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SavingsCalculator } from "@/components/marketing/savings-calculator";

export const metadata: Metadata = {
  title: "Calculadora de economia administrativa",
  description:
    "Simule um cenário hipotético de redução de horas administrativas na gestão de agendas da sua clínica, com premissas explícitas e cálculo local.",
};

export default function CalculatorPage() {
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 md:px-10 md:py-16">
      <Link
        href="/"
        className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-secondary transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Voltar para a página inicial
      </Link>

      <header className="mt-6 max-w-[780px]">
        <p className="text-xs font-semibold tracking-[0.06em] text-primary uppercase">
          Simulação transparente
        </p>
        <h1 className="type-heading-lg mt-3 text-ink">
          Calcule o potencial de economia da sua clínica
        </h1>
        <p className="mt-4 text-[1.125rem] leading-[1.55] text-secondary">
          Ajuste as horas mensais dedicadas ao planejamento da grade, um cenário
          alternativo, o custo administrativo por hora e, se desejar, custos
          mensais considerados. Todo o cálculo acontece localmente no navegador,
          sem coleta de dados pessoais ou clínicos.
        </p>
      </header>

      <section aria-label="Simulador completo" className="mt-10">
        <SavingsCalculator variant="full" />
      </section>

      {/* Methodology & worked synthetic example */}
      <section
        aria-labelledby="metodologia-heading"
        className="mt-16 grid grid-cols-1 gap-8 rounded-[36px] bg-stone p-6 sm:p-10 lg:grid-cols-2"
      >
        <div>
          <h2 id="metodologia-heading" className="type-heading-sm text-ink">
            Premissas e fórmula utilizada
          </h2>
          <p className="mt-3 text-[0.96875rem] leading-relaxed text-secondary">
            Esta calculadora apresenta uma hipótese de trabalho para apoiar sua
            análise. Ela não aplica percentuais ocultos de economia e separa
            claramente esforço administrativo de capacidade clínica.
          </p>

          <div className="mt-5 space-y-2 rounded-[20px] border border-rule bg-surface p-5 font-mono text-xs leading-relaxed text-ink sm:text-sm">
            <p>horasLiberadas = max(0, horasAtuais − horasCenario)</p>
            <p>economiaBruta = horasLiberadas × custoHoraAdministrativa</p>
            <p>resultadoLiquido = economiaBruta − custosMensaisInformados</p>
          </div>

          <ul className="mt-5 space-y-2 text-sm leading-relaxed text-secondary">
            <li>
              • Sem custos mensais informados, exibimos apenas a{" "}
              <strong className="font-medium text-ink">estimativa bruta</strong>.
            </li>
            <li>
              • Quando os custos informados superam a estimativa bruta, o{" "}
              <strong className="font-medium text-ink">
                resultado líquido negativo
              </strong>{" "}
              é exibido e explicado.
            </li>
            <li>
              • Horas administrativas liberadas não equivalem a novas vagas de
              terapia nem a receita adicional garantida.
            </li>
          </ul>
        </div>

        <div className="rounded-[24px] border border-rule/80 bg-surface p-6">
          <p className="text-xs font-semibold tracking-[0.05em] text-primary uppercase">
            Exemplo sintético para verificação
          </p>
          <h3 className="mt-2 text-lg font-medium text-ink">
            Como interpretar os números
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-secondary">
            Os valores abaixo são meramente ilustrativos e não representam média
            de mercado nem meta de resultado:
          </p>

          <dl className="mt-5 space-y-3 border-t border-rule/75 pt-4 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-secondary">Horas mensais atuais</dt>
              <dd className="tabular-nums font-medium text-ink">40 h/mês</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-secondary">Cenário alternativo informado</dt>
              <dd className="tabular-nums font-medium text-ink">30 h/mês</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-secondary">Custo administrativo por hora</dt>
              <dd className="tabular-nums font-medium text-ink">R$ 50,00</dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-rule/75 pt-3">
              <dt className="font-medium text-ink">Estimativa bruta mensal</dt>
              <dd className="tabular-nums font-semibold text-primary">
                10 h/mês · R$ 500,00
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-secondary">
                Com R$ 600,00 de custos mensais informados
              </dt>
              <dd className="tabular-nums font-semibold text-error">
                −R$ 100,00 líquidos
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </div>
  );
}
