"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { expiredDestination } from "@/lib/workspace/routing";
import { signOutLocal, watchSession } from "./session";

const Logout = createContext<() => void>(() => {});

export function LogoutButton() {
  const logout = useLogout();
  return <button type="button" onClick={logout}
    className="min-h-11 rounded-xl px-3 text-sm font-medium text-primary hover:bg-stone">Sair</button>;
}

export function useLogout() {
  return useContext(Logout);
}

export function SessionBoundary({ children }: { children: ReactNode }) {
  const [state, setState] = useState<"open" | "pending" | "failed">("open");
  const busy = useRef(false);
  const leaving = useRef(false);

  const logout = useCallback(async () => {
    if (busy.current) return;
    busy.current = leaving.current = true;
    setState("pending");
    const result = await signOutLocal();
    if (result.state === "signed_out") window.location.replace("/login");
    else {
      setState("failed");
      busy.current = false;
    }
  }, []);

  useEffect(() => {
    function leave(expired: boolean) {
      if (leaving.current) return;
      leaving.current = true;
      setState("pending");
      const destination = expiredDestination(location.pathname, location.hash);
      // Keep the internal path out of login request logs. Never copy the query.
      const fragment = destination === "/app" ? "" : "#" + destination;
      window.location.replace(expired ? "/login?expired=1" + fragment : "/login");
    }
    function ended() {
      if (/^\/(app(?:\/|$)|reset-password$)/.test(location.pathname)) leave(false);
    }
    const expire = () => leave(true);
    window.addEventListener("gradeleve:expired", expire);
    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = watchSession(ended);
    } catch {
      // Public pages can be built without Auth configuration.
    }
    return () => {
      unsubscribe?.();
      window.removeEventListener("gradeleve:expired", expire);
    };
  }, []);

  if (state !== "open") return (
    <main id="conteudo-principal" className="mx-auto max-w-md space-y-4 p-8">
      {state === "pending" ? <p role="status">Saindo…</p> : (
        <>
          <p role="alert">Não foi possível concluir a saída</p>
          <Button onClick={logout}>Tentar novamente</Button>
        </>
      )}
    </main>
  );
  return <Logout.Provider value={logout}>{children}</Logout.Provider>;
}
