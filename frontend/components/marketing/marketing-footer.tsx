import Link from "next/link";
import { GradeLeveLogo } from "@/components/brand/gradeleve-logo";

const FOOTER_GROUPS = [
  {
    title: "Produto",
    links: [
      { label: "O desafio da grade", href: "/#produto" },
      { label: "Como funciona", href: "/#como-funciona" },
      { label: "Calculadora de economia", href: "/calculator" },
    ],
  },
  {
    title: "Informações",
    links: [
      { label: "Planos e preços", href: "/pricing" },
      { label: "Perguntas frequentes", href: "/faq" },
      { label: "Quem somos", href: "/#quem-somos" },
    ],
  },
  {
    title: "Acesso",
    links: [
      { label: "Entrar", href: "/login" },
      { label: "Criar conta", href: "/sign-up" },
    ],
  },
] as const;

export function MarketingFooter() {
  return (
    <footer className="px-3 pb-4 pt-6 sm:px-4 md:px-6 md:pb-6">
      <div className="surface-dark surface-island mx-auto max-w-[1920px] bg-ink px-6 py-12 text-canvas sm:px-10 md:px-14 md:py-16">
        <div className="mx-auto max-w-[1200px]">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1.6fr)] lg:gap-16">
            <div className="max-w-md space-y-4">
              <Link
                href="/"
                className="inline-block rounded-xl py-1"
                aria-label="GradeLeve — Voltar ao início"
              >
                <GradeLeveLogo variant="dark" />
              </Link>
              <p className="text-[1.0625rem] leading-relaxed text-canvas/85">
                Otimização inteligente de agendas clínicas para equipes
                multidisciplinares. Menos trabalho administrativo, mais clareza
                para cuidar.
              </p>
              <p className="text-sm leading-relaxed text-canvas/65">
                Versão de validação do produto em desenvolvimento. Demonstrações
                e simulações desta página utilizam dados ilustrativos.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
              {FOOTER_GROUPS.map((group) => (
                <div key={group.title}>
                  <h2 className="text-sm font-semibold tracking-[0.04em] text-mint uppercase">
                    {group.title}
                  </h2>
                  <ul className="mt-4 space-y-3">
                    {group.links.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          className="inline-flex min-h-[36px] items-center text-[0.9375rem] text-canvas/85 underline-offset-4 transition-colors hover:text-canvas hover:underline"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-12 flex flex-col gap-3 border-t border-canvas/15 pt-6 text-sm text-canvas/65 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} GradeLeve · Prévia de validação</p>
            <p>
              Privacidade e termos institucionais serão publicados após revisão
              jurídica antes do piloto comercial.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
