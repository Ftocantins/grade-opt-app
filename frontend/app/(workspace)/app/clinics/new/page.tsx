"use client";

import Link from "next/link";
import { OnboardingWizard } from "@/components/workspace/onboarding-wizard";
import { WorkspaceHeader } from "@/components/workspace/app-shell";
import { useWorkspaceAccess } from "@/lib/auth/workspace-access";

export default function ClinicSetupPage() {
  const { entry } = useWorkspaceAccess();
  return (
    <>
      <WorkspaceHeader />
      <main id="conteudo-principal" tabIndex={-1} className="mx-auto max-w-3xl space-y-5 px-5 py-12">
        <Link href="/app/clinics" className="text-primary underline">Voltar para minhas clínicas</Link>
        <h1 className="type-heading-sm">Configurar nova clínica</h1>
        {entry.clinic_creation.allowed ? (
          <OnboardingWizard key={entry.user.id} userId={entry.user.id} />
        ) : <p role="status">Criação de clínica indisponível.</p>}
      </main>
    </>
  );
}
