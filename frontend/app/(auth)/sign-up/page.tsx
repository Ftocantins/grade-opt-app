import Link from "next/link";
import { EntryForm } from "../entry-form";

export const metadata = { title: "Crie sua conta" };

export default function SignUpPage() {
  return (
    <>
      <h1 className="type-heading-sm">Crie sua conta</h1>
      {process.env.NODE_ENV === "production" ? (
        <p className="mt-4" role="status">O cadastro de novas contas está temporariamente indisponível.</p>
      ) : (
        <>
          <p className="mt-2 text-sm text-secondary">Use o mesmo e-mail da compra da assinatura.</p>
          <EntryForm kind="signup" />
        </>
      )}
      <p className="mt-6 border-t border-rule pt-5 text-sm">
        Já possui conta? <Link href="/login" className="text-primary underline">Entrar</Link>
      </p>
    </>
  );
}
