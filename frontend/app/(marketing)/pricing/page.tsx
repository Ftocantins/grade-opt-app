import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Info } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Planos e preços",
  description:
    "Informações transparentes sobre o estágio de definição comercial, planos e modalidades de acesso do GradeLeve.",
};

const CORE_CAPABILITIES = [
  "Agenda semanal interativa com visões por clínica, profissional e paciente.",
  "Motor de otimização matemática (OR-Tools CP-SAT) para admissão de novos pacientes com respeito à continuidade terapêutica.",
  "Alternativas estruturadas diante de capacidade insuficiente, com revisão e decisão pela equipe.",
  "Alocação manual com validação independente de conflitos pelo backend.",
  "Configuração inicial simplificada (dados da clínica e funcionamento) e controle de permissões por papel.",
] as const;

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 md:px-10 md:py-16">
      <Link
        href="/"
        className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-secondary transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Voltar para a página inicial
      </Link>

      <header className="mt-6 max-w-[740px]">
        <p className="text-xs font-semibold tracking-[0.06em] text-primary uppercase">
          Modelo comercial em definição
        </p>
        <h1 className="type-heading-lg mt-3 text-ink">Planos e preços</h1>
        <p className="mt-4 text-[1.125rem] leading-[1.55] text-secondary">
          Os planos, valores em reais, faixas por porte de clínica e condições
          de contratação do GradeLeve ainda estão sendo definidos antes do
          lançamento comercial.
        </p>
      </header>

      <section className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div className="rounded-[36px] border border-rule/80 bg-surface p-7 shadow-subtle sm:p-10">
          <div className="flex items-start gap-3 rounded-[20px] border border-primary/25 bg-stage-base/65 p-4 text-sm text-ink">
            <Info
              className="mt-0.5 h-5 w-5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <p className="leading-relaxed">
              Preferimos manter esta página transparente em vez de publicar
              valores provisórios ou promessas de período gratuito ainda não
              aprovadas. Quando a oferta comercial for formalizada, esta página
              exibirá cada plano com periodicidade, limites e tabela comparativa.
            </p>
          </div>

          <h2 className="type-heading-sm mt-8 text-ink">
            O que está previsto no núcleo da plataforma
          </h2>
          <ul className="mt-5 space-y-3.5">
            {CORE_CAPABILITIES.map((item) => (
              <li
                key={item}
                className="flex items-start gap-3 text-[0.96875rem] leading-relaxed text-secondary"
              >
                <span className="mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-stage-base text-primary">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <aside className="flex flex-col justify-between rounded-[36px] bg-stone p-7 sm:p-10">
          <div>
            <p className="text-xs font-semibold tracking-[0.05em] text-primary uppercase">
              Enquanto isso
            </p>
            <h2 className="type-heading-sm mt-3 text-ink">
              Explore a calculadora administrativa
            </h2>
            <p className="mt-3 text-[0.96875rem] leading-relaxed text-secondary">
              Você pode testar diferentes hipóteses de tempo dedicado à agenda e
              até incluir um custo mensal próprio na calculadora completa para
              avaliar cenários líquidos.
            </p>
          </div>

          <div className="mt-8 flex flex-col gap-3">
            <ButtonLink href="/calculator" variant="primary" size="md">
              Abrir calculadora completa
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </ButtonLink>
            <ButtonLink href="/faq" variant="outline" size="md">
              Ler perguntas frequentes
            </ButtonLink>
          </div>
        </aside>
      </section>
    </div>
  );
}
