"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useEntry } from "@/app/(auth)/use-entry";

export function ConfirmEmail() {
  const entry = useEntry();
  const hash = useRef<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (hash.current !== null) return;
    const params = new URLSearchParams(window.location.search);
    hash.current = params.get("type") === "email" ? params.get("token_hash") ?? "" : "";
    window.history.replaceState(null, "", "/auth/confirm");
    setReady(true);
  }, []);

  if (!ready) return <p aria-live="polite">Aguarde…</p>;
  if (!hash.current || entry.code === "invalid_link") {
    return (
      <>
        <h1 role="alert" className="type-heading-sm">Link inválido ou expirado.</h1>
        <Link href="/check-email" className="mt-6 inline-block text-primary underline">Solicitar novo e-mail</Link>
      </>
    );
  }
  return (
    <>
      <h1 className="type-heading-sm">Confirme seu e-mail</h1>
      <p className="my-5 text-sm text-secondary">
        Confirme apenas se você solicitou a criação desta conta no GradeLeve.
      </p>
      {entry.error && <p role="alert">{entry.error}</p>}
      <Button className="w-full" disabled={entry.disabled} onClick={() => {
        if (hash.current) void entry.submit({ kind: "verify", hash: hash.current });
      }}>Confirmar e-mail</Button>
      <p aria-live="polite">{entry.status}</p>
    </>
  );
}
