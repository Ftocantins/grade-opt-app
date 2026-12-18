import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { GradeLeveLogo } from "@/components/brand/gradeleve-logo";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <header className="px-4 py-5 sm:px-8">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4">
          <Link
            href="/"
            className="rounded-xl py-1"
            aria-label="GradeLeve — Página inicial"
          >
            <GradeLeveLogo variant="light" />
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3 text-sm font-medium text-secondary transition-colors hover:bg-stone hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Voltar ao site
          </Link>
        </div>
      </header>

      <main
        id="conteudo-principal"
        className="mx-auto flex w-full max-w-[1200px] flex-1 items-center px-4 py-8 sm:px-8"
      >
        <div className="grid w-full grid-cols-1 items-stretch gap-8 lg:grid-cols-[minmax(0,480px)_minmax(0,1fr)]">
          <div className="rounded-[32px] border border-rule/80 bg-surface p-7 shadow-subtle sm:p-10">
            {children}
          </div>

          <aside
            aria-label="Contexto de acesso do GradeLeve"
            className="product-atmosphere hidden flex-col justify-between rounded-[36px] p-10 lg:flex"
          >
            <div className="max-w-md space-y-4">
              <p className="text-xs font-semibold tracking-[0.06em] text-primary uppercase">
                Acesso por clínica
              </p>
              <h2 className="type-editorial text-ink">
                Uma grade complexa que se torna leve.
              </h2>
              <p className="text-[1rem] leading-relaxed text-ink/80">
                Após a autenticação, o contexto da clínica é resolvido no
                servidor: gestores recorrentes abrem diretamente sua clínica,
                convidados acessam a clínica autorizada e novos gestores
                configuram apenas dados institucionais e horários de
                funcionamento.
              </p>
            </div>

            <div className="rounded-[24px] border border-surface/90 bg-surface/92 p-5 text-sm shadow-subtle">
              <p className="font-medium text-ink">
                Segurança e controle de permissões
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-secondary">
                A autenticação prevista utiliza Supabase Auth (e-mail/senha e
                Google quando ativado), com isolamento por clínica e validação
                de permissões no backend.
              </p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
