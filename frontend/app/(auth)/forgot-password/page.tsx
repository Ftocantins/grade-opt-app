import Link from "next/link";
import { EntryForm } from "../entry-form";

export const metadata = { title: "Recuperar senha" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="type-heading-sm">Recuperar senha</h1>
      <p className="mt-3 text-sm text-secondary">Informe seu e-mail cadastrado e confira a caixa de entrada e o spam.</p>
      <EntryForm kind="recovery" />
      <Link href="/login" className="text-sm text-primary underline">Voltar para entrar</Link>
    </>
  );
}
