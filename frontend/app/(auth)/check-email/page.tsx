import Link from "next/link";
import { EntryForm } from "../entry-form";

export const metadata = { title: "Confira seu e-mail" };

export default function CheckEmailPage() {
  return (
    <>
      <h1 className="type-heading-sm">Confira seu e-mail</h1>
      <p className="mt-3 text-sm leading-relaxed text-secondary" role="status">
        Se o cadastro puder ser concluído, você receberá um link de confirmação.
        Verifique também a pasta de spam.
      </p>
      <h2 className="mt-6 border-t border-rule pt-5 font-medium">Não recebeu? Informe seu e-mail para reenviar.</h2>
      <EntryForm kind="resend" />
      <Link href="/login" className="text-sm text-primary underline">Voltar para entrar</Link>
    </>
  );
}
