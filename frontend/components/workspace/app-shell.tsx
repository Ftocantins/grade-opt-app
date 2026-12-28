"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeftRight, Building2, CalendarDays, LayoutDashboard } from "lucide-react";
import { GradeLeveLogo } from "@/components/brand/gradeleve-logo";
import { LogoutButton } from "@/lib/auth/session-boundary";
import { useWorkspaceAccess } from "@/lib/auth/workspace-access";
import { destination, permitted, rememberClinic, sections } from "@/lib/workspace/routing";

export function WorkspaceHeader() {
  return (
    <header className="border-b border-rule bg-surface px-5">
      <div className="mx-auto flex min-h-18 max-w-5xl items-center justify-between">
        <Link href="/app/clinics" aria-label="GradeLeve — Minhas clínicas"><GradeLeveLogo /></Link>
        <LogoutButton />
      </div>
    </header>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { entry, membership } = useWorkspaceAccess();
  const router = useRouter();
  const section = usePathname().split("/")[3] ?? "";
  const allowed = membership && permitted(membership, section);

  useEffect(() => {
    if (!membership) return;
    if (!section) router.replace(destination(membership));
    else if (allowed) rememberClinic(entry.user.id, membership);
  }, [allowed, entry.user.id, membership, router, section]);

  if (membership && !section) {
    return <main id="conteudo-principal" tabIndex={-1} aria-busy="true" className="p-8">Verificando acesso…</main>;
  }

  return (
    <>
      <WorkspaceHeader />
      <main id="conteudo-principal" tabIndex={-1} className="mx-auto max-w-5xl px-5 py-8 sm:py-12">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <Link href="/app/clinics" className="inline-flex items-center gap-2 text-sm font-medium text-primary underline-offset-4 hover:underline">
              <Building2 size={16} aria-hidden="true" /> Minhas clínicas
            </Link>
            {membership && (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <p className="text-xl font-semibold break-words [overflow-wrap:anywhere]">{membership.clinic_name}</p>
                <span className="rounded-full bg-stage-base px-3 py-1 text-sm text-primary">
                  {membership.role === "gestor" ? "Gestor" : "Gerente"}
                </span>
              </div>
            )}
          </div>
          {membership && entry.memberships.length > 1 && (
            <details className="w-full rounded-2xl border border-rule bg-surface sm:w-64">
              <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-4 text-sm font-medium text-primary">
                <ArrowLeftRight size={16} aria-hidden="true" /> Trocar de clínica
              </summary>
              <ul className="max-h-60 overflow-auto border-t border-rule p-2 text-sm">
                {entry.memberships.filter(m => m.clinic_id !== membership.clinic_id).map(m => (
                  <li key={m.clinic_id}>
                    <Link href={destination(m, allowed ? section : "")}
                      className="block rounded-xl px-3 py-3 [overflow-wrap:anywhere] hover:bg-stage-base">
                      {m.clinic_name} · {m.role === "gestor" ? "Gestor" : "Gerente"}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
        {membership && (
          <nav aria-label="Navegação da clínica" className="mt-8 flex gap-2 border-b border-rule pb-3">
            {(["dashboard", "schedule"] as const).map(key => {
              if (!permitted(membership, key)) return null;
              const Icon = key === "dashboard" ? LayoutDashboard : CalendarDays;
              return (
                <Link key={key} href={destination(membership, key)} aria-current={section === key ? "page" : undefined}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-medium text-primary hover:bg-stone aria-[current=page]:bg-stage-base">
                  <Icon size={17} aria-hidden="true" /> {sections[key]}
                </Link>
              );
            })}
          </nav>
        )}
        {allowed ? children : (
          <h1 role="alert" className="type-heading-sm mt-8">Acesso indisponível.</h1>
        )}
      </main>
    </>
  );
}
