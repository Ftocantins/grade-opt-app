import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { FaqAccordion } from "@/components/marketing/faq-accordion";
import { ButtonLink } from "@/components/ui/button";
import { FAQ_CATEGORIES, FAQ_ITEMS } from "@/lib/content/landing";

export const metadata: Metadata = {
  title: "Perguntas frequentes",
  description:
    "Tire suas dúvidas sobre o GradeLeve, implantação simplificada, motor de otimização de agendas, uso de IA e contratação.",
};

function categorySlug(category: string): string {
  return category
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "-");
}

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 md:px-10 md:py-16">
      <Link
        href="/"
        className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-secondary transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Voltar para a página inicial
      </Link>

      <header className="mt-6 max-w-[760px]">
        <p className="text-xs font-semibold tracking-[0.06em] text-primary uppercase">
          Central de dúvidas
        </p>
        <h1 className="type-editorial mt-3 text-ink">Perguntas frequentes</h1>
        <p className="mt-4 text-[1.125rem] leading-[1.55] text-secondary">
          Reunimos respostas claras sobre o escopo do GradeLeve, como o motor
          matemático apoia decisões de agenda e o que está planejado para as
          próximas etapas.
        </p>

        {/* Category jump links */}
        <nav
          aria-label="Categorias de perguntas"
          className="mt-7 flex flex-wrap gap-2"
        >
          {FAQ_CATEGORIES.map((category) => (
            <a
              key={category}
              href={`#${categorySlug(category)}`}
              className="inline-flex min-h-[40px] items-center rounded-full border border-rule bg-surface px-4 text-sm font-medium text-ink transition-colors hover:border-primary/40 hover:bg-stone"
            >
              {category}
            </a>
          ))}
        </nav>
      </header>

      <div className="mt-12 max-w-[770px] space-y-12">
        {FAQ_CATEGORIES.map((category) => {
          const items = FAQ_ITEMS.filter((item) => item.category === category);
          const slug = categorySlug(category);
          return (
            <section
              key={category}
              id={slug}
              aria-labelledby={`${slug}-heading`}
            >
              <h2
                id={`${slug}-heading`}
                className="type-heading-sm mb-5 text-ink"
              >
                {category}
              </h2>
              <FaqAccordion items={items} labelledBy={`${slug}-heading`} />
            </section>
          );
        })}
      </div>

      <section className="mt-16 rounded-[36px] bg-stone p-7 sm:p-10">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-xl">
            <h2 className="type-heading-sm text-ink">
              Quer testar um cenário para sua clínica?
            </h2>
            <p className="mt-2 text-[0.96875rem] leading-relaxed text-secondary">
              Use a calculadora local para simular o impacto potencial no tempo
              administrativo dedicado à grade.
            </p>
          </div>
          <ButtonLink href="/calculator" variant="primary" size="md">
            Abrir calculadora
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </ButtonLink>
        </div>
      </section>
    </div>
  );
}
