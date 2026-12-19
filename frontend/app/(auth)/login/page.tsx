import type { Metadata } from "next";
import Link from "next/link";
import { Info } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Entrar na sua conta",
  description:
    "Acesse o ambiente do GradeLeve para gerenciar a agenda da sua clínica multidisciplinar.",
};

export default function LoginPage() {
  return (
    <div>
      <h1 className="type-heading-sm text-ink">Entrar na sua conta</h1>
      <p className="mt-2 text-sm leading-relaxed text-secondary">
        Acesse a agenda e o painel da sua clínica com seu e-mail cadastrado.
      </p>

      <div
        role="status"
        className="mt-6 flex items-start gap-3 rounded-[18px] border border-primary/25 bg-stage-base/70 p-4 text-xs leading-relaxed text-ink"
      >
        <Info
          className="mt-0.5 h-4 w-4 shrink-0 text-primary"
          aria-hidden="true"
        />
        <p>
          <strong className="font-semibold">Prévia visual:</strong> a
          autenticação via Supabase Auth ainda não está conectada neste
          ambiente. Por segurança, o envio de credenciais permanece desativado.
        </p>
      </div>

      <form className="mt-6 space-y-4" aria-label="Formulário de login">
        <div>
          <label
            htmlFor="login-email"
            className="block text-sm font-medium text-ink"
          >
            E-mail
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="nome@suaclinica.com.br"
            disabled
            className="mt-1.5 min-h-[48px] w-full rounded-[14px] border border-control-border/60 bg-stone/60 px-4 text-base text-ink placeholder:text-secondary/60 disabled:cursor-not-allowed"
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-sm font-medium text-ink"
          >
            Senha
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            disabled
            className="mt-1.5 min-h-[48px] w-full rounded-[14px] border border-control-border/60 bg-stone/60 px-4 text-base text-ink placeholder:text-secondary/60 disabled:cursor-not-allowed"
          />
        </div>

        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled
          className="mt-2 w-full"
        >
          Entrar (indisponível na prévia)
        </Button>
      </form>

      <div className="mt-6 rounded-[22px] border border-primary/25 bg-stage-base/45 p-5">
        <p className="text-xs font-semibold tracking-[0.04em] text-primary uppercase">
          Protótipo pós-login (dados sintéticos)
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-secondary">
          Explore o dashboard, a configuração inicial e a agenda semanal
          interativa com clínicas fictícias — sem enviar credenciais nem
          acessar dados reais.
        </p>
        <ButtonLink
          href="/app"
          variant="outline"
          size="compact"
          className="mt-4 w-full bg-surface"
        >
          Explorar protótipo autenticado
        </ButtonLink>
      </div>

      <p className="mt-6 border-t border-rule/75 pt-5 text-center text-sm text-secondary">
        Ainda não tem conta?{" "}
        <Link
          href="/sign-up"
          className="font-medium text-primary underline underline-offset-4 hover:text-primary-hover"
        >
          Criar conta
        </Link>
      </p>
    </div>
  );
}
