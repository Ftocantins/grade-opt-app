"use client";

import Link from "next/link";
import { WorkspaceHeader } from "@/components/workspace/app-shell";
import { useWorkspaceAccess } from "@/lib/auth/workspace-access";

export default function ClinicSetupPage() {
  const { entry } = useWorkspaceAccess();
  return (
    <>
      <WorkspaceHeader />
      <main id="conteudo-principal" tabIndex={-1} className="mx-auto max-w-3xl space-y-5 px-5 py-12">
        <h1 className="type-heading-sm">Configurar nova clínica</h1>
        <p role="status">{entry.clinic_creation.allowed
          ? "A configuração de novas clínicas estará disponível em breve."
          : "Criação de clínica indisponível."}</p>
        <Link href="/app/clinics" className="text-primary underline">Voltar para minhas clínicas</Link>
      </main>
    </>
  );
}
