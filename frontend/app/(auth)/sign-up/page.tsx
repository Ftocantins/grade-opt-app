import type { Metadata } from "next";
import Link from "next/link";
import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Crie sua conta",
  description:
    "Crie sua conta no GradeLeve e inicie a configuração simplificada da sua clínica de terapias.",
};

export default function SignUpPage() {
  return (
    <div>
      <h1 className="type-heading-sm text-ink">Crie sua conta</h1>
      <p className="mt-2 text-sm leading-relaxed text-secondary">
        Na próxima etapa após o cadastro, você informará apenas os dados
        institucionais da clínica e os horários de funcionamento — sem
        cadastros obrigatórios de pacientes ou profissionais na entrada.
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
          <strong className="font-semibold">Prévia visual:</strong> a criação de
          contas será habilitada quando a autenticação (Supabase Auth) e as
          condições comerciais de acesso forem ativadas.
        </p>
      </div>

      <form
        className="mt-6 space-y-4"
        aria-label="Formulário de criação de conta"
      >
        <div>
          <label
            htmlFor="signup-name"
            className="block text-sm font-medium text-ink"
          >
            Nome completo
          </label>
          <input
            id="signup-name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Seu nome"
            disabled
            className="mt-1.5 min-h-[48px] w-full rounded-[14px] border border-control-border/60 bg-stone/60 px-4 text-base text-ink placeholder:text-secondary/60 disabled:cursor-not-allowed"
          />
        </div>

        <div>
          <label
            htmlFor="signup-email"
            className="block text-sm font-medium text-ink"
          >
            E-mail profissional
          </label>
          <input
            id="signup-email"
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
            htmlFor="signup-password"
            className="block text-sm font-medium text-ink"
          >
            Senha
          </label>
          <p className="mt-0.5 text-xs text-secondary">
            Mínimo de 8 caracteres quando o cadastro estiver ativo.
          </p>
          <input
            id="signup-password"
            name="password"
            type="password"
            autoComplete="new-password"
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
          Criar conta (indisponível na prévia)
        </Button>
      </form>

      <p className="mt-6 border-t border-rule/75 pt-5 text-center text-sm text-secondary">
        Já possui conta?{" "}
        <Link
          href="/login"
          className="font-medium text-primary underline underline-offset-4 hover:text-primary-hover"
        >
          Entrar
        </Link>
      </p>
    </div>
  );
}
