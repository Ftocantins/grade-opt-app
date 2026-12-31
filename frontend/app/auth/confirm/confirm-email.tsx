"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useEntry } from "@/app/(auth)/use-entry";

export function ConfirmEmail() {
  const entry = useEntry();
  const hash = useRef<string | null>(null);
  const [recovery, setRecovery] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (hash.current !== null) return;
    const params = new URLSearchParams(window.location.search);
    const type = params.get("type");
    setRecovery(type === "recovery");
    hash.current = type === "email" || type === "recovery" ? params.get("token_hash") ?? "" : "";
    window.history.replaceState(null, "", "/auth/confirm");
    setReady(true);
  }, []);

  if (!ready) return <p aria-live="polite">Aguarde…</p>;
  if (!hash.current || entry.code === "invalid_link") {
    return (
      <>
        <h1 role="alert" className="type-heading-sm">Link inválido ou expirado.</h1>
        <Link href={recovery ? "/forgot-password" : "/check-email"} className="mt-6 inline-block text-primary underline">Solicitar novo e-mail</Link>
      </>
    );
  }
  return (
    <>
      <h1 className="type-heading-sm">{recovery ? "Redefina sua senha" : "Confirme seu e-mail"}</h1>
      <p className="my-5 text-sm text-secondary">
        {recovery ? "Continue apenas se você solicitou a alteração da senha."
          : "Confirme apenas se você solicitou a criação desta conta no GradeLeve."}
      </p>
      {entry.error && <p role="alert">{entry.error}</p>}
      <Button className="w-full" disabled={entry.disabled} onClick={() => {
        if (hash.current) void entry.submit({ kind: recovery ? "verifyRecovery" : "verify", hash: hash.current });
      }}>{recovery ? "Continuar para redefinir senha" : "Confirmar e-mail"}</Button>
      <p aria-live="polite">{entry.status}</p>
    </>
  );
}
