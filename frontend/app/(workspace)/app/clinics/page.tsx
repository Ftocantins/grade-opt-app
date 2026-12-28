"use client";

import Link from "next/link";
import { ArrowRight, Building2, Plus } from "lucide-react";
import { WorkspaceHeader } from "@/components/workspace/app-shell";
import { ButtonLink } from "@/components/ui/button";
import { useWorkspaceAccess } from "@/lib/auth/workspace-access";
import { destination } from "@/lib/workspace/routing";

export default function ClinicsSelectorPage() {
  const { entry } = useWorkspaceAccess();
  return (
    <>
      <WorkspaceHeader />
      <main id="conteudo-principal" tabIndex={-1} className="mx-auto max-w-3xl px-5 py-10 sm:py-16">
        <p className="mb-3 text-sm font-medium break-all text-primary">{entry.user.email}</p>
        <h1 className="type-heading-sm">{entry.memberships.length ? "Escolha uma clínica" : "Você ainda não tem uma clínica."}</h1>
        {entry.memberships.length > 0 && (
          <ul className="mt-7 space-y-3">
            {entry.memberships.map(member => (
              <li key={member.clinic_id}>
                <Link href={destination(member)}
                  className="group flex items-center gap-4 rounded-3xl border border-rule bg-surface p-5 shadow-subtle transition-colors hover:border-primary">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-stage-base text-primary">
                    <Building2 size={21} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold [overflow-wrap:anywhere]">{member.clinic_name}</span>
                    <span className="text-sm text-secondary">{member.role === "gestor" ? "Gestor" : "Gerente"}</span>
                  </span>
                  <ArrowRight className="shrink-0 text-primary" size={20} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-8 border-t border-rule pt-6">
          {entry.clinic_creation.allowed ? (
            <ButtonLink href="/app/clinics/new"><Plus size={18} aria-hidden="true" />Configurar nova clínica</ButtonLink>
          ) : <p className="text-sm text-secondary">Criação de clínica indisponível.</p>}
        </div>
      </main>
    </>
  );
}
