"use client";

import Link from "next/link";
import { useState } from "react";
import { notices } from "@/lib/api/clinics";
import { ArrowRight, Building2, CalendarDays, Plus } from "lucide-react";
import { WorkspaceHeader } from "@/components/workspace/app-shell";
import { buttonClasses, ButtonLink } from "@/components/ui/button";
import { useWorkspaceAccess } from "@/lib/auth/workspace-access";
import { acknowledgeCreationReview, creationReviewReason, loadDraft, startSetup } from "@/lib/workspace/onboarding";
import { destination } from "@/lib/workspace/routing";

export default function ClinicsSelectorPage() {
  const { entry } = useWorkspaceAccess();
  const { draft } = loadDraft(entry.user.id);
  const committed = draft.committedClinicId;
  // A stale conflict URL must not re-arm review after acknowledgment or account change.
  const fragment = window.location.hash.slice(1);
  const reason = creationReviewReason(entry.user.id, draft) ?? (fragment === "idempotency_conflict" ? "" : fragment);
  const notice = Object.hasOwn(notices, reason) ? notices[reason as keyof typeof notices] : null;
  const [reviewed, setReviewed] = useState(false);
  const review = reason === "lost" || reason === "idempotency_conflict";
  return (
    <>
      <WorkspaceHeader />
      <main id="conteudo-principal" tabIndex={-1} className="mx-auto max-w-3xl px-5 py-10 sm:py-16">
        <p className="mb-3 text-sm font-medium break-all text-primary">{entry.user.email}</p>
        <h1 className="type-heading-sm">{entry.memberships.length ? "Escolha uma clínica" : "Você ainda não tem uma clínica."}</h1>
        {notice && <p role="alert" className="mt-4 font-medium text-red-800">{notice}</p>}
        {review && <p className="mt-2">Confira se a clínica já aparece na lista antes de iniciar uma nova criação.</p>}
        {entry.memberships.length > 0 && (
          <ul aria-label="Minhas clínicas" className="mt-7 grid gap-4 sm:grid-cols-2">
            {entry.memberships.map(member => (
              <li key={member.clinic_id}
                className="flex min-w-0 flex-col gap-5 rounded-3xl border border-rule bg-surface p-5 shadow-subtle">
                <div className="flex flex-1 items-start gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-stage-base text-primary">
                    <Building2 size={21} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-semibold [overflow-wrap:anywhere]">{member.clinic_name}</h2>
                    <p className="text-sm text-secondary">{member.role === "gestor" ? "Gestor" : "Gerente"}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  <ButtonLink href={destination(member)} size="compact">
                    Abrir clínica
                    <span className="sr-only">{member.clinic_name} {member.role === "gestor" ? "Gestor" : "Gerente"}</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </ButtonLink>
                  <ButtonLink href={destination(member, "schedule")} variant="ghost" size="compact">
                    <CalendarDays size={16} aria-hidden="true" />
                    Agenda <span className="sr-only">de {member.clinic_name}</span>
                  </ButtonLink>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-8 border-t border-rule pt-6">
          {committed ? (
            <ButtonLink href="/app/clinics/new">Reabrir clínica</ButtonLink>
          ) : entry.clinic_creation.allowed && review && !reviewed ? (
            <button type="button" className="min-h-11 text-primary underline" onClick={() => {
              acknowledgeCreationReview(entry.user.id);
              history.replaceState(history.state, "", location.pathname);
              setReviewed(true);
            }}>
              Já conferi minhas clínicas
            </button>
          ) : entry.clinic_creation.allowed ? (
            <Link href="/app/clinics/new" className={buttonClasses()}
              onNavigate={() => startSetup(entry.user.id)}>
              <Plus size={18} aria-hidden="true" />Configurar nova clínica
            </Link>
          ) : <p className="text-sm text-secondary">Criação de clínica indisponível.</p>}
        </div>
      </main>
    </>
  );
}
