import Link from "next/link";
import { EntryForm } from "../entry-form";

export const metadata = { title: "Entrar na sua conta" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ expired?: string }> }) {
  const expired = (await searchParams).expired === "1";
  return (
    <>
      <h1 className="type-heading-sm">Entrar na sua conta</h1>
      <p className="mt-2 text-sm text-secondary">Acesse o GradeLeve com seu e-mail cadastrado.</p>
      {expired && <p role="alert">Sua sessão expirou.</p>}
      <EntryForm kind="login" />
      <Link href="/forgot-password" className="text-sm text-primary underline">Esqueci minha senha</Link>
      {process.env.NODE_ENV !== "production" && (
        <p className="mt-6 border-t border-rule pt-5 text-sm">
          Já assinou? <Link href="/sign-up" className="text-primary underline">Criar conta</Link>
        </p>
      )}
    </>
  );
}
