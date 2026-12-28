"use client";

import { LogoutButton } from "./session-boundary";
import { useWorkspaceAccess } from "./workspace-access";

export function VerifiedEntry() {
  const { entry, membership } = useWorkspaceAccess();
  return (
    <main id="conteudo-principal" tabIndex={-1}
      className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center gap-4 px-5 text-center">
      <h1 className="type-heading-sm">{membership?.clinic_name ?? "Acesso verificado"}</h1>
      <p className="break-all text-secondary">{entry.user.email}</p>
      {!entry.memberships.length && <p>Você ainda não tem uma clínica.</p>}
      <LogoutButton />
    </main>
  );
}
