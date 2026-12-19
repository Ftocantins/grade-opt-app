"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import type { Clinic } from "@/lib/workspace/types";
import {
  queryWorkspaceAssistant,
  type AiAssistantReply,
} from "@/lib/workspace/ai-simulator";

const PROMPT_CHIPS = [
  "Horários livres de Psicologia?",
  "Quais pendências aguardam decisão?",
  "Agenda do Paciente A",
  "Carga dos profissionais",
] as const;

interface Message {
  id: string;
  role: "user" | "assistant";
  text?: string;
  reply?: AiAssistantReply;
}

export function AiAssistantPanel({ clinic }: { clinic: Clinic }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);

  const runQuery = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const reply = queryWorkspaceAssistant(clinic, trimmed);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", text: trimmed },
      { id: `a-${Date.now() + 1}`, role: "assistant", reply },
    ]);
    setInput("");
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    runQuery(input);
  };

  return (
    <div className="fixed right-4 bottom-4 z-30 flex flex-col items-end sm:right-6 sm:bottom-6">
      {open ? (
        <section
          aria-label="Assistente contextual de IA (simulação)"
          className="mb-3 flex h-[min(460px,calc(100dvh-7rem))] w-[min(360px,calc(100vw-2rem))] flex-col overflow-hidden rounded-[24px] border border-rule bg-surface shadow-floating"
        >
          <header className="flex items-center justify-between gap-2 border-b border-rule/80 bg-stage-base/60 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-canvas">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">
                  Assistente GradeLeve
                </p>
                <p className="text-[0.6875rem] text-secondary">
                  Leitura autorizada · {clinic.name.split("—")[0]?.trim()}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Recolher assistente de IA"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-secondary hover:bg-surface hover:text-ink cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </header>

          <div className="flex items-center gap-2 border-b border-rule/70 bg-canvas px-4 py-2 text-[0.6875rem] text-secondary">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
            <span>
              Simulação de consultas autorizadas — sem acesso direto ao banco.
            </span>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {messages.length === 0 ? (
              <div className="space-y-3">
                <p className="text-xs leading-relaxed text-secondary">
                  Faça uma pergunta rápida sobre os dados sintéticos desta
                  clínica. O assistente mapeia sua frase para intenções
                  permitidas.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {PROMPT_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => runQuery(chip)}
                      className="rounded-full border border-rule bg-canvas px-3 py-1.5 text-left text-xs font-medium text-ink transition-colors hover:border-primary/40 hover:bg-stage-base/60 cursor-pointer"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) =>
                msg.role === "user" ? (
                  <div
                    key={msg.id}
                    className="ml-8 rounded-2xl rounded-tr-sm bg-primary px-3.5 py-2 text-xs text-canvas"
                  >
                    {msg.text}
                  </div>
                ) : msg.reply ? (
                  <div
                    key={msg.id}
                    className="mr-4 space-y-2 rounded-2xl rounded-tl-sm border border-rule/80 bg-canvas p-3 text-xs text-ink"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-ink">
                        {msg.reply.title}
                      </span>
                      <span className="shrink-0 rounded-md bg-stone px-1.5 py-0.5 font-mono text-[0.625rem] text-secondary">
                        {msg.reply.intent}
                      </span>
                    </div>
                    <p className="leading-relaxed text-secondary">
                      {msg.reply.answer}
                    </p>
                    {msg.reply.bullets.length > 0 ? (
                      <ul className="space-y-1 border-t border-rule/60 pt-2 text-[0.71875rem] text-ink">
                        {msg.reply.bullets.map((line, i) => (
                          <li key={i}>• {line}</li>
                        ))}
                      </ul>
                    ) : null}
                    {msg.reply.link ? (
                      <Link
                        href={msg.reply.link.href}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1 pt-1 font-medium text-primary underline underline-offset-4 hover:text-primary-hover"
                      >
                        {msg.reply.link.label}
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    ) : null}
                  </div>
                ) : null
              )
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-rule/80 bg-surface p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pergunte sobre agenda ou pendências..."
              aria-label="Pergunta ao assistente contextual"
              className="min-h-[40px] flex-1 rounded-xl border border-control-border/70 bg-canvas px-3 text-xs text-ink placeholder:text-secondary/65 focus:border-primary"
            />
            <button
              type="submit"
              aria-label="Enviar pergunta"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-canvas transition-colors hover:bg-primary-hover cursor-pointer"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? "Fechar assistente de IA" : "Abrir assistente de IA"}
        className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-primary/25 bg-ink px-4 py-2.5 text-sm font-medium text-canvas shadow-floating transition-colors hover:bg-primary cursor-pointer"
      >
        <Sparkles className="h-4 w-4 text-mint" aria-hidden="true" />
        <span className="hidden sm:inline">Assistente IA</span>
      </button>
    </div>
  );
}
