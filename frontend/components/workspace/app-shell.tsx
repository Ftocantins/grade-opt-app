"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeftRight, Building2, CalendarDays, LayoutDashboard, Plus } from "lucide-react";
import { GradeLeveLogo } from "@/components/brand/gradeleve-logo";
import { LogoutButton } from "@/lib/auth/session-boundary";
import { useWorkspaceAccess } from "@/lib/auth/workspace-access";
import { loadDraft, saveDraft } from "@/lib/workspace/onboarding";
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

function ClinicDropdown({ currentId, section }: { currentId: string; section: string }) {
  const { entry } = useWorkspaceAccess();
  const menu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function dismiss(event: Event) {
      const current = menu.current;
      if (current?.open && event.target instanceof Node && !current.contains(event.target)) {
        current.open = false;
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, []);

  const link = "flex min-h-11 items-center gap-2 rounded-xl px-3 py-2 hover:bg-stage-base";
  return (
    <details ref={menu} className="relative w-full rounded-2xl border border-rule bg-surface sm:w-64"
      onKeyDown={event => {
        if (event.key === "Escape" && event.currentTarget.open) {
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }
      }}>
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-4 text-sm font-medium text-primary">
        <ArrowLeftRight size={16} aria-hidden="true" />
        {entry.memberships.length > 1 ? "Trocar de clínica" : "Opções da clínica"}
      </summary>
      <div className="absolute inset-x-0 top-full z-10 mt-2 max-h-[60dvh] overflow-auto rounded-2xl border border-rule bg-surface p-2 text-sm shadow-lg">
        <ul className="max-h-60 overflow-auto border-b border-rule pb-2">
          {entry.memberships.map(member => {
            const label = member.clinic_name + " · " + (member.role === "gestor" ? "Gestor" : "Gerente");
            return (
              <li key={member.clinic_id} className="[overflow-wrap:anywhere]">
                {member.clinic_id === currentId ? (
                  <span aria-current="true" className="block rounded-xl bg-stage-base px-3 py-3 font-medium text-primary">
                    {label}<span className="sr-only"> (atual)</span>
                  </span>
                ) : (
                  <Link href={destination(member, section)} className={link}>{label}</Link>
                )}
              </li>
            );
          })}
        </ul>
        <Link href="/app/clinics" className={link}>
          <Building2 size={16} aria-hidden="true" /> Ver todas as clínicas
        </Link>
        {entry.clinic_creation.allowed && (
          <Link href="/app/clinics/new" className={link + " font-medium text-primary"}>
            <Plus size={16} aria-hidden="true" /> Configurar nova clínica
          </Link>
        )}
      </div>
    </details>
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
    else if (allowed) {
      rememberClinic(entry.user.id, membership);
      if (loadDraft(entry.user.id).draft.committedClinicId === membership.clinic_id) {
        saveDraft(entry.user.id, null);
      }
    }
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
          {membership && <ClinicDropdown currentId={membership.clinic_id} section={allowed ? section : ""} />}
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
