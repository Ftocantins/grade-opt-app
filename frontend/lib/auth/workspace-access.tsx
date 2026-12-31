"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { getMe, type EntryResult, type Membership, type WorkspaceEntry } from "@/lib/api/me";
import { canContinueSetup, endSetup, rememberReview, syncConflictReview } from "@/lib/workspace/onboarding";
import { LogoutButton } from "./session-boundary";

const Access = createContext<{ entry: WorkspaceEntry; membership: Membership | null; refreshAfterCreation: () => void } | null>(null);

export function useWorkspaceAccess() {
  const access = useContext(Access);
  if (!access) throw new Error("Workspace access has not been verified");
  return access;
}

function clearRevokedSelection(entry: WorkspaceEntry) {
  try {
    const key = "gradeleve:active:" + entry.user.id;
    const selected = sessionStorage.getItem(key);
    if (selected !== null && !entry.memberships.some(m => m.clinic_id === selected)) sessionStorage.removeItem(key);
  } catch {
    // Access checks do not depend on browser storage.
  }
}

function Retry({ seconds, retry, created }: { seconds: number; retry: () => void; created: boolean }) {
  const [remaining, setRemaining] = useState(seconds);
  useEffect(() => {
    if (!remaining) return;
    const timer = setTimeout(() => setRemaining(remaining - 1), 1000);
    return () => clearTimeout(timer);
  }, [remaining]);
  return (
    <>
      <p role="alert">{created ? "Clínica criada." : "Não foi possível verificar seu acesso."}</p>
      <Button disabled={remaining > 0} onClick={retry}>
        {remaining ? `Tente novamente em ${remaining} s.` : created ? "Tentar abrir novamente" : "Tentar novamente"}
      </Button>
    </>
  );
}

function AccessCheck({ clinicId, children }: { clinicId: string | null; children: ReactNode }) {
  const selector = usePathname() === "/app/clinics";
  const [result, setResult] = useState<EntryResult | null>(null);
  const [creator, setCreator] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let retryAt = 0;
    let active: AbortController | undefined;
    let timer: ReturnType<typeof setTimeout>;
    function cancel() {
      clearTimeout(timer);
      active?.abort();
      active = undefined;
    }
    function hide() {
      cancel();
      setResult(null);
    }
    function check() {
      if (active || document.hidden) return;
      if (Date.now() < retryAt) {
        setResult({ state: "limited", seconds: Math.ceil((retryAt - Date.now()) / 1000) });
        return;
      }
      setResult(null);
      const controller = new AbortController();
      active = controller;
      timer = setTimeout(() => {
        cancel();
        setResult({ state: "unavailable" });
      }, 15000);
      void getMe(controller.signal).then(next => {
        if (controller.signal.aborted) return;
        clearTimeout(timer);
        active = undefined;
        if (next.state === "limited") retryAt = Date.now() + next.seconds * 1000;
        if (next.state === "verified") {
          clearRevokedSelection(next.entry);
          const onSelector = location.pathname === "/app/clinics";
          syncConflictReview(next.entry.user.id, onSelector);
          if (!canContinueSetup(next.entry.user.id) || !next.entry.clinic_creation.allowed) endSetup();
          if (onSelector && location.hash === "#lost") rememberReview(next.entry.user.id, "lost");
          if (location.pathname === "/app/clinics/new" && location.hash === "#idempotency_conflict") {
            rememberReview(next.entry.user.id, "idempotency_conflict");
          }
        }
        setResult(next);
      });
    }
    function newSession() {
      retryAt = 0;
      hide();
      check();
    }
    function visibility() {
      if (document.hidden) hide();
      else check();
    }
    function restore(event: PageTransitionEvent) {
      if (event.persisted) check();
    }

    check();
    window.addEventListener("focus", check);
    window.addEventListener("gradeleve:signed-in", newSession);
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", restore);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      cancel();
      window.removeEventListener("focus", check);
      window.removeEventListener("gradeleve:signed-in", newSession);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", restore);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [attempt]);

  const entry = result?.state === "verified" ? result.entry : null;
  const membership = entry?.memberships.find(m => m.clinic_id === clinicId) ?? null;
  if (entry && (!creator || creator === entry.user.id) && (!clinicId || membership)) {
    const refreshAfterCreation = () => {
      // Unmount the submitted wizard before resolving the new membership.
      setCreator(entry.user.id);
      setResult(null);
      setAttempt(n => n + 1);
    };
    return <Access.Provider key={entry.user.id} value={{ entry, membership, refreshAfterCreation }}>{children}</Access.Provider>;
  }

  const checking = !result || result.state === "unauthenticated";
  return (
    <main id="conteudo-principal" tabIndex={-1} aria-busy={checking}
      className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center gap-5 px-5 text-center">
      {checking ? (
        <>
          <p role="status">Verificando acesso…{selector && " Carregando clínicas…"}</p>
          {selector && (
            <div aria-hidden="true" className="grid w-full gap-4 motion-safe:animate-pulse sm:grid-cols-2">
              <div className="h-36 rounded-3xl bg-stone" />
              <div className="h-36 rounded-3xl bg-stone" />
            </div>
          )}
        </>
      )
        : result.state === "unavailable" || result.state === "limited" ? (
          <Retry created={!!creator} seconds={result.state === "limited" ? result.seconds : 0} retry={() => setAttempt(n => n + 1)} />
        ) : (
          <>
            <h1 role="alert" className="type-heading-sm">Clínica indisponível para esta conta.</h1>
            <Link href="/app/clinics" className="text-primary underline">Voltar ao seletor de clínicas</Link>
          </>
        )}
      {creator && (result?.state === "unavailable" || result?.state === "limited") && (
        <Link href="/app/clinics" className="text-primary underline">Voltar ao seletor de clínicas</Link>
      )}
      {!checking && <LogoutButton />}
    </main>
  );
}

export function WorkspaceAccess({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // Access rechecks remount the wizard. Only leaving setup ends the visit.
  useEffect(() => {
    if (pathname !== "/app/clinics/new") {
      endSetup();
      return;
    }
    window.addEventListener("pagehide", endSetup);
    return () => {
      window.removeEventListener("pagehide", endSetup);
      endSetup();
    };
  }, [pathname]);
  const segment = pathname.split("/")[2];
  const clinicId = segment && segment !== "clinics" ? segment : null;
  // Change scope during render so the previous clinic cannot paint on navigation.
  return <AccessCheck key={clinicId ?? pathname} clinicId={clinicId}>{children}</AccessCheck>;
}
