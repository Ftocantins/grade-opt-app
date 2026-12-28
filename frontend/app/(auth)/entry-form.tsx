"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { useEntry } from "./use-entry";

const inputClass = "mt-1.5 min-h-12 w-full rounded-[14px] border border-control-border/60 bg-surface px-4 text-base text-ink";
const labels = { recovery: "Enviar link de recuperação", signup: "Criar conta", login: "Entrar", resend: "Reenviar" };

export function EntryForm({ kind }: { kind: keyof typeof labels }) {
  const entry = useEntry();
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (entry.disabled) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const name = String(values.get("name") ?? "").trim();
    const email = String(values.get("email") ?? "").trim();
    const password = String(values.get("password") ?? "");
    const invalid: Record<string, string> = {};
    if (kind === "signup" && (!name || name.length > 120)) invalid.name = "Informe seu nome completo com até 120 caracteres.";
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        || (form.elements.namedItem("email") as HTMLInputElement).validity.typeMismatch) {
      invalid.email = "Informe um e-mail válido com até 254 caracteres.";
    }
    if (kind !== "resend" && kind !== "recovery" && password.length < 8) invalid.password = "Use pelo menos 8 caracteres.";
    setErrors(invalid);
    const first = Object.keys(invalid)[0];
    if (first) {
      (form.elements.namedItem(first) as HTMLInputElement).focus();
      return;
    }
    if (kind === "resend" || kind === "recovery") void entry.submit({ kind, email });
    else if (kind === "login") void entry.submit({ kind, email, password });
    else void entry.submit({ kind, email, password, name });
  }

  function field(id: string, label: string, type: string, autoComplete: string) {
    return (
      <div>
        <label htmlFor={id} className="block text-sm font-medium">{label}</label>
        <input id={id} name={id} type={type} autoComplete={autoComplete} required
          className={inputClass} readOnly={entry.pending} aria-invalid={!!errors[id]}
          aria-describedby={errors[id] ? id + "-error" : undefined} />
        {errors[id] && <p id={id + "-error"} role="alert" className="mt-1 text-sm text-red-800">{errors[id]}</p>}
      </div>
    );
  }

  return (
    <form method="post" noValidate onSubmit={submit} className="mt-6 space-y-4" aria-busy={entry.pending}>
      {kind === "signup" && field("name", "Nome completo", "text", "name")}
      {field("email", "E-mail", "email", "email")}
      {kind !== "resend" && kind !== "recovery" && field("password", kind === "signup" ? "Senha (mínimo de 8 caracteres)" : "Senha",
        "password", kind === "signup" ? "new-password" : "current-password")}
      {entry.error && <p role="alert" className="text-sm text-red-800">{entry.error}</p>}
      {entry.code === "confirmation_required" && <Link className="text-primary underline" href="/check-email">Reenviar confirmação</Link>}
      <Button type="submit" disabled={entry.disabled} className="w-full">{labels[kind]}</Button>
      <p aria-live="polite" className="text-sm text-secondary">
        {entry.status ?? (entry.sent && (kind === "recovery"
          ? "Se houver uma conta com este e-mail, você receberá um link para redefinir a senha."
          : "Se o cadastro estiver pendente, você receberá um novo e-mail."))}
      </p>
    </form>
  );
}
