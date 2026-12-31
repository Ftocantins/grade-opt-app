"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { canContinueSetup, creationReviewReason, loadDraft, saveDraft } from "@/lib/workspace/onboarding";
import { destination, rememberClinic } from "@/lib/workspace/routing";
import { OnboardingWizard, RefreshSelector } from "@/components/workspace/onboarding-wizard";
import { WorkspaceHeader } from "@/components/workspace/app-shell";
import { useWorkspaceAccess } from "@/lib/auth/workspace-access";

function OpenCommittedClinic({ id }: { id: string }) {
  const { entry, refreshAfterCreation } = useWorkspaceAccess();
  const [stalled, setStalled] = useState(false);
  const started = useRef(false);
  const router = useRouter();
  const member = entry.memberships.find(m => m.clinic_id === id);
  useEffect(() => {
    if (!member) {
      // A definitive denial must not trap the account in setup.
      saveDraft(entry.user.id, null);
      return;
    }
    if (!started.current) {
      started.current = true;
      rememberClinic(entry.user.id, member);
      router.replace(destination(member));
    }
    // A client transition can stall without rejecting a promise.
    const timer = setTimeout(() => setStalled(true), 15000);
    return () => clearTimeout(timer);
  }, [entry.user.id, member, router]);

  if (member && stalled) return (
    <div className="space-y-3">
      <p role="alert">Clínica criada.</p>
      <Button onClick={refreshAfterCreation}>Tentar abrir novamente</Button>
    </div>
  );
  return member ? <p role="status">Abrindo clínica…</p>
    : <p role="alert">Clínica indisponível para esta conta.</p>;
}

export default function ClinicSetupPage() {
  const [busy, setBusy] = useState(false);
  const { entry, refreshAfterCreation } = useWorkspaceAccess();
  // Each mount follows a fresh protected GET /me, including reload and retry.
  const [{ committed, redirect }] = useState(() => {
    const { draft } = loadDraft(entry.user.id);
    const committed = draft.committedClinicId;
    if (committed) return { committed };
    const reason = creationReviewReason(entry.user.id, draft);
    if (reason) return { redirect: reason } as const;
    if (draft.pendingKey) return {};
    if (location.hash === "#confirmar-criacao" || location.hash === "#lost") {
      return { redirect: "lost" as const };
    }
    if (entry.memberships.length && !canContinueSetup(entry.user.id)) {
      return { redirect: "selector" as const };
    }
    return {};
  });
  if (redirect) return <RefreshSelector reason={redirect === "selector" ? undefined : redirect} />;
  return (
    <>
      {!busy && <WorkspaceHeader />}
      <main id="conteudo-principal" tabIndex={-1} className="mx-auto max-w-3xl space-y-5 px-5 py-12">
        {!busy && <Link href="/app/clinics" className="text-primary underline">Voltar para minhas clínicas</Link>}
        <h1 className="type-heading-sm">Configurar nova clínica</h1>
        {committed ? <OpenCommittedClinic id={committed} /> : (
          <OnboardingWizard key={entry.user.id} userId={entry.user.id}
            allowed={entry.clinic_creation.allowed} onBusy={setBusy} onCommitted={refreshAfterCreation} />
        )}
      </main>
    </>
  );
}
