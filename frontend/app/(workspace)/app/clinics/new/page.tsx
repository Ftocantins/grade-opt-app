"use client";

import { useState } from "react";
import Link from "next/link";
import { OnboardingWizard } from "@/components/workspace/onboarding-wizard";
import { WorkspaceHeader } from "@/components/workspace/app-shell";
import { useWorkspaceAccess } from "@/lib/auth/workspace-access";

export default function ClinicSetupPage() {
  const [busy, setBusy] = useState(false);
  const { entry } = useWorkspaceAccess();
  return (
    <>
      {!busy && <WorkspaceHeader />}
      <main id="conteudo-principal" tabIndex={-1} className="mx-auto max-w-3xl space-y-5 px-5 py-12">
        {!busy && <Link href="/app/clinics" className="text-primary underline">Voltar para minhas clínicas</Link>}
        <h1 className="type-heading-sm">Configurar nova clínica</h1>
        <OnboardingWizard key={entry.user.id} userId={entry.user.id}
          allowed={entry.clinic_creation.allowed} onBusy={setBusy} />
      </main>
    </>
  );
}
