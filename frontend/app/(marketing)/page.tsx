import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarRange,
  Clock,
  HeartHandshake,
  Layers,
  ShieldCheck,
  Sliders,
  UserCheck,
  Users,
} from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import {
  HeroScheduleStage,
  InteractiveScheduleChapter,
} from "@/components/marketing/product-preview";
import { ProcessOverview } from "@/components/marketing/process-overview";
import { AdmissionPreview } from "@/components/marketing/admission-preview";
import { OperationsGrid } from "@/components/marketing/operations-grid";
import { SavingsCalculator } from "@/components/marketing/savings-calculator";
import { FaqAccordion } from "@/components/marketing/faq-accordion";
import { LANDING_FAQ_ITEMS } from "@/lib/content/landing";

export default function LandingPage() {
  return (
    <>
      {/* S1 — Hero */}
      <section className="px-3 pt-4 pb-8 sm:px-4 md:px-6 md:pt-6">
        <div className="surface-island mx-auto max-w-[1920px] bg-stone px-4 pt-12 pb-10 sm:px-8 sm:pt-16 sm:pb-14 md:px-10 md:pt-20 md:pb-16">
          <div className="mx-auto max-w-[1200px]">
            <div className="mx-auto max-w-[740px] text-center">
              <h1 className="type-display text-ink">
                Organize a grade de horários da sua clínica de terapias.
              </h1>
              <p className="mx-auto mt-6 max-w-[600px] text-[1.125rem] leading-[1.55] text-secondary md:text-[1.25rem]">
                O GradeLeve foi pensado para clínicas multidisciplinares que
                precisam conciliar disponibilidade, especialidades e continuidade
                do cuidado, com menos esforço no planejamento da agenda.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
                <ButtonLink href="#economia" variant="primary" size="md">
                  Calcule sua economia
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </ButtonLink>
                <ButtonLink href="#como-funciona" variant="outline" size="md">
                  Conheça a plataforma
                </ButtonLink>
              </div>
            </div>

            <HeroScheduleStage />
          </div>
        </div>
      </section>

      {/* S2 — O problema (#produto) */}
      <section
        id="produto"
        className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 md:px-10 md:py-24"
      >
        <div className="max-w-[700px]">
          <p className="text-xs font-semibold tracking-[0.06em] text-primary uppercase">
            O desafio da grade multidisciplinar
          </p>
          <h2 className="type-heading-lg mt-3 text-ink">
            Montar uma grade clínica não é só preencher horários.
          </h2>
          <p className="mt-5 text-[1.125rem] leading-[1.55] text-secondary">
            Cada atendimento precisa combinar a terapia correta, os horários
            disponíveis e os profissionais vinculados. Quando entra um novo
            paciente, esses detalhes fazem toda a diferença.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 border-t border-rule pt-10 md:grid-cols-3 md:gap-10">
          <div className="space-y-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] bg-stage-base text-primary">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="text-[1.25rem] font-medium leading-[1.35] text-ink">
              Especialidades e cargas
            </h3>
            <p className="text-[1rem] leading-[1.6] text-secondary">
              Concilie a demanda semanal de terapias com a habilitação e a
              capacidade real de cada profissional da equipe.
            </p>
          </div>

          <div className="space-y-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] bg-stage-base text-primary">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="text-[1.25rem] font-medium leading-[1.35] text-ink">
              Disponibilidade
            </h3>
            <p className="text-[1rem] leading-[1.6] text-secondary">
              Considere as janelas de pacientes, os turnos dos profissionais e os
              horários de funcionamento da clínica sem sobreposições.
            </p>
          </div>

          <div className="space-y-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] bg-stage-base text-primary">
              <HeartHandshake className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="text-[1.25rem] font-medium leading-[1.35] text-ink">
              Continuidade terapêutica
            </h3>
            <p className="text-[1rem] leading-[1.6] text-secondary">
              Preserve vínculos terapêuticos definidos ao planejar encaixes e
              alterações, evitando trocas inadvertidas de terapeuta.
            </p>
          </div>
        </div>
      </section>

      {/* S3 — Como funciona (#como-funciona) */}
      <section
        id="como-funciona"
        className="px-3 py-6 sm:px-4 md:px-6"
      >
        <div className="surface-island mx-auto max-w-[1920px] bg-stone px-4 py-14 sm:px-8 md:px-10 md:py-24">
          <div className="mx-auto max-w-[1200px]">
            <div className="max-w-[680px]">
              <p className="text-xs font-semibold tracking-[0.06em] text-primary uppercase">
                Como funciona
              </p>
              <h2 className="type-heading-lg mt-3 text-ink">
                Da rotina da clínica à grade organizada.
              </h2>
              <p className="mt-4 text-[1.125rem] leading-[1.55] text-secondary">
                Comece com sua estrutura de atendimento, revise as informações e
                avalie a organização da agenda com transparência em cada etapa.
              </p>
            </div>

            <div className="mt-12">
              <ProcessOverview />
            </div>
          </div>
        </div>
      </section>

      {/* S4 — Capítulo central: Agenda */}
      <section className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 md:px-10 md:py-24">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-16">
          <div className="space-y-6">
            <h2 className="type-editorial text-ink">
              Uma agenda que acompanha a clínica.
            </h2>
            <p className="text-[1.125rem] leading-[1.55] text-secondary">
              A proposta do GradeLeve é reunir a semana da clínica em uma
              visualização clara e permitir mudar de perspectiva sem perder o
              contexto.
            </p>

            <ul className="divide-y divide-rule border-t border-rule pt-2">
              <li className="flex items-start gap-4 py-5">
                <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-stage-base text-primary">
                  <CalendarRange className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-[1.0625rem] font-medium text-ink">
                    Agenda da clínica
                  </h3>
                  <p className="mt-1 text-[0.96875rem] leading-[1.55] text-secondary">
                    Visão semanal consolidada para acompanhar atendimentos,
                    janelas livres e propostas em revisão.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-4 py-5">
                <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-stage-base text-primary">
                  <UserCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-[1.0625rem] font-medium text-ink">
                    Por profissional
                  </h3>
                  <p className="mt-1 text-[0.96875rem] leading-[1.55] text-secondary">
                    Visualize carga, especialidade e horários livres de cada
                    terapeuta respeitando sua disponibilidade declarada.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-4 py-5">
                <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-stage-base text-primary">
                  <Users className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-[1.0625rem] font-medium text-ink">
                    Por paciente
                  </h3>
                  <p className="mt-1 text-[0.96875rem] leading-[1.55] text-secondary">
                    Acompanhe todas as terapias semanais, turnos e vínculos
                    obrigatórios de cada pessoa em uma mesma tela.
                  </p>
                </div>
              </li>
            </ul>
          </div>

          <InteractiveScheduleChapter />
        </div>
      </section>

      {/* S5 — Capítulo central: Admissão e otimização */}
      <section className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 md:px-10 md:py-20">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-16">
          {/* Text appears first on mobile, right column on desktop */}
          <div className="space-y-6 lg:order-2">
            <h2 className="type-editorial text-ink">
              Um novo paciente, mais clareza para decidir.
            </h2>
            <p className="text-[1.125rem] leading-[1.55] text-secondary">
              Avalie horários para uma nova admissão sem ignorar atendimentos
              existentes. Quando a demanda não cabe, compare alternativas em vez
              de começar a grade do zero.
            </p>

            <ul className="divide-y divide-rule border-t border-rule pt-2">
              <li className="flex items-start gap-4 py-5">
                <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-stage-base text-primary">
                  <Sliders className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-[1.0625rem] font-medium text-ink">
                    Encaixes compatíveis
                  </h3>
                  <p className="mt-1 text-[0.96875rem] leading-[1.55] text-secondary">
                    O motor matemático (OR-Tools CP-SAT) avalia demanda por
                    especialidade, disponibilidade e vínculos antes de sugerir
                    horários.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-4 py-5">
                <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-stage-base text-primary">
                  <CalendarRange className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-[1.0625rem] font-medium text-ink">
                    Alternativas orientadas pela capacidade
                  </h3>
                  <p className="mt-1 text-[0.96875rem] leading-[1.55] text-secondary">
                    Diante de capacidade insuficiente, compare horas adicionais,
                    remanejamento limitado, oferta parcial ou início posterior.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-4 py-5">
                <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-stage-base text-primary">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-[1.0625rem] font-medium text-ink">
                    Controle da equipe
                  </h3>
                  <p className="mt-1 text-[0.96875rem] leading-[1.55] text-secondary">
                    Proposta, validação e efetivação são etapas distintas. A
                    alocação manual com checagem de conflitos permanece sempre
                    disponível.
                  </p>
                </div>
              </li>
            </ul>
          </div>

          <div className="lg:order-1">
            <AdmissionPreview />
          </div>
        </div>
      </section>

      {/* S6 — Dados e operação */}
      <section className="px-3 py-6 sm:px-4 md:px-6">
        <div className="surface-island mx-auto max-w-[1920px] bg-stone px-4 py-14 sm:px-8 md:px-10 md:py-24">
          <div className="mx-auto max-w-[1200px]">
            <div className="max-w-[680px]">
              <h2 className="type-heading-lg text-ink">
                Menos trabalho na organização dos dados.
              </h2>
            </div>

            <div className="mt-8">
              <OperationsGrid />
            </div>
          </div>
        </div>
      </section>

      {/* S7 — Calculadora de economia (#economia) */}
      <section
        id="economia"
        className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 md:px-10 md:py-24"
      >
        <div className="max-w-[720px]">
          <p className="text-xs font-semibold tracking-[0.06em] text-primary uppercase">
            Simulador administrativo
          </p>
          <h2 className="type-heading-lg mt-3 text-ink">
            Quanto tempo de gestão sua clínica pode recuperar?
          </h2>
          <p className="mt-4 text-[1.125rem] leading-[1.55] text-secondary">
            Explore um cenário de redução do esforço administrativo, com
            premissas que você pode ajustar. A estimativa não representa uma
            economia observada nem garantida.
          </p>
        </div>

        <div className="mt-10">
          <SavingsCalculator variant="embedded" />
        </div>
      </section>

      {/* S8 — Quem somos + confiança (#quem-somos) */}
      <section
        id="quem-somos"
        className="px-3 py-6 sm:px-4 md:px-6"
      >
        <div className="surface-island mx-auto max-w-[1920px] bg-stone px-4 py-14 sm:px-8 md:px-10 md:py-20">
          <div className="mx-auto max-w-[1200px]">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-16">
              <div>
                <p className="text-xs font-semibold tracking-[0.06em] text-primary uppercase">
                  Propósito e direção técnica
                </p>
                <h2 className="type-heading-lg mt-3 text-ink">
                  Tecnologia para uma rotina de cuidado mais organizada.
                </h2>
                <p className="mt-5 text-[1.0625rem] leading-[1.6] text-secondary">
                  O GradeLeve nasce do propósito de aplicar otimização matemática
                  à organização de agendas em clínicas multidisciplinares. A ideia
                  é tornar decisões de planejamento mais claras, preservando o
                  controle da equipe e a continuidade do cuidado.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-1">
                <div className="rounded-[24px] border border-rule/80 bg-surface p-5">
                  <h3 className="text-[1.0625rem] font-medium text-ink">
                    Restrições de atendimento
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-secondary">
                    Viabilidade clínica e vínculos obrigatórios vêm antes de
                    qualquer preferência de pontuação no motor de otimização.
                  </p>
                </div>

                <div className="rounded-[24px] border border-rule/80 bg-surface p-5">
                  <h3 className="text-[1.0625rem] font-medium text-ink">
                    Decisões sob controle da clínica
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-secondary">
                    O backend valida regras, permissões e conflitos. A IA apoia
                    leitura e organização, sem acesso direto ao banco de dados.
                  </p>
                </div>

                <div className="rounded-[24px] border border-rule/80 bg-surface p-5">
                  <h3 className="text-[1.0625rem] font-medium text-ink">
                    Respeito à privacidade
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-secondary">
                    Direção técnica voltada à minimização de dados e separação
                    por clínica, com políticas formais a validar antes do piloto.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* S9 — FAQ (#faq) */}
      <section
        id="faq"
        className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 md:px-10 md:py-24"
      >
        <div className="mx-auto max-w-[770px]">
          <div className="text-center">
            <h2 id="faq-landing-heading" className="type-editorial text-ink">
              Dúvidas frequentes
            </h2>
            <p className="mt-3 text-[1.0625rem] text-secondary">
              Respostas diretas sobre a proposta do GradeLeve, o papel da
              otimização matemática e o estágio atual da plataforma.
            </p>
          </div>

          <div className="mt-10">
            <FaqAccordion
              items={LANDING_FAQ_ITEMS}
              labelledBy="faq-landing-heading"
            />
          </div>

          <div className="mt-8 text-center">
            <Link
              href="/faq"
              className="inline-flex min-h-[44px] items-center gap-2 text-[0.96875rem] font-medium text-primary underline underline-offset-4 hover:text-primary-hover"
            >
              Ver todas as dúvidas
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* S10 — Conversão final + encerramento */}
      <section className="mx-auto max-w-[1280px] px-4 pt-4 pb-12 sm:px-6 md:px-10 md:pb-16">
        <div className="rounded-[36px] border border-rule/75 bg-stone p-6 sm:rounded-[48px] sm:p-10 md:p-12">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12">
            <div>
              <h2 className="type-heading-lg text-ink">
                Menos trabalho. Mais tempo para cuidar.
              </h2>
              <p className="mt-4 text-[1.125rem] leading-[1.55] text-secondary">
                Conheça o potencial de uma grade mais organizada para sua
                clínica e explore uma simulação transparente de esforço
                administrativo.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <ButtonLink href="#economia" variant="primary" size="md">
                  Calcule sua economia
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </ButtonLink>
                <ButtonLink href="/pricing" variant="outline" size="md">
                  Ver planos e acesso
                </ButtonLink>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-[28px] bg-stage-base shadow-floating">
              <Image
                src="/images/closing-team.jpg"
                alt="Dois profissionais adultos de uma clínica multidisciplinar revisando o planejamento semanal em um notebook em ambiente claro e organizado."
                width={1376}
                height={768}
                sizes="(max-width: 1024px) 100vw, 620px"
                className="h-auto w-full object-cover"
              />
              <div className="absolute right-4 bottom-4 left-4 flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-surface/80 bg-surface/92 px-4 py-3 text-xs shadow-subtle backdrop-blur-sm sm:left-auto sm:max-w-xs">
                <div>
                  <p className="font-semibold text-ink">Grade em revisão</p>
                  <p className="text-secondary">
                    Encaixe proposto · decisão da equipe
                  </p>
                </div>
                <span className="rounded-full bg-stage-base px-2.5 py-1 font-medium text-primary">
                  Ilustrativo
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
