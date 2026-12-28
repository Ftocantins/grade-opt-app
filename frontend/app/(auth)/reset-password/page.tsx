"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { canReset } from "@/lib/auth/recovery";
import { useEntry } from "../use-entry";

export default function ResetPasswordPage() {
  const [valid, setValid] = useState<boolean>();
  const [error, setError] = useState("");
  const entry = useEntry();
  useEffect(() => { setValid(canReset()); }, []);

  if (valid === undefined) return <p role="status">Verificando acesso…</p>;
  if (!valid || entry.code === "invalid_link") return (
    <>
      <h1 className="type-heading-sm">Solicite um novo link</h1>
      <p className="my-4" role="alert">Link inválido ou expirado.</p>
      <Link href="/forgot-password" className="text-primary underline">Recuperar senha</Link>
    </>
  );

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const password = String(values.get("password") ?? "");
    if (password.length < 8 || password !== values.get("repeat")) {
      const short = password.length < 8;
      setError(short ? "Use pelo menos 8 caracteres." : "As senhas não coincidem.");
      (form.elements.namedItem(short ? "password" : "repeat") as HTMLInputElement).focus();
      return;
    }
    setError("");
    void entry.submit({ kind: "reset", password });
  }

  return (
    <>
      <h1 className="type-heading-sm">Escolha uma nova senha</h1>
      <form method="post" onSubmit={save} noValidate aria-busy={entry.pending} className="mt-6 space-y-4">
        {["password", "repeat"].map(name => (
          <label key={name} className="block text-sm font-medium">
            {name === "password" ? "Nova senha (mínimo de 8 caracteres)" : "Confirme a nova senha"}
            <input name={name} type="password" autoComplete="new-password" required readOnly={entry.pending}
              className="mt-2 min-h-12 w-full rounded-xl border border-control-border px-4 text-base" />
          </label>
        ))}
        {(error || entry.error) && <p role="alert">{error || (entry.code === "invalid_input"
          ? "Escolha uma senha diferente e mais forte." : entry.error)}</p>}
        <Button type="submit" disabled={entry.disabled} className="w-full">Salvar nova senha</Button>
        <p aria-live="polite">{entry.status}</p>
      </form>
    </>
  );
}
