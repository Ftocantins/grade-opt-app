"use client";

import { useState } from "react";
import { RotateCcw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/lib/workspace/store";
import type { Clinic } from "@/lib/workspace/types";
import { SettingsTabs } from "./settings-tabs";

function remainingDays(expiresAt: string): number {
  const diff = new Date(expiresAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (24 * 60 * 60 * 1000)));
}

export function TrashRecoveryView({ clinic }: { clinic: Clinic }) {
  const { restoreDeletedItem } = useWorkspace();
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold tracking-[0.06em] text-primary uppercase">
          Janela de recuperação · 30 dias (D16)
        </p>
        <h1 className="type-heading-sm mt-1 text-ink">
          Itens excluídos e recuperação
        </h1>
        <p className="mt-1 text-sm text-secondary">
          Itens excluídos permanecem recuperáveis por 30 dias. Restaurar uma
          sessão executa revalidação completa contra a grade atual para não
          recriar conflitos.
        </p>
      </header>

      <SettingsTabs clinicId={clinic.id} />

      {feedback ? (
        <div
          role="status"
          className={`rounded-2xl border px-4 py-3 text-xs font-medium ${
            feedback.ok
              ? "border-primary/25 bg-stage-base/60 text-ink"
              : "border-error/30 bg-[#FDF3F2] text-error"
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      {clinic.deletedItems.length === 0 ? (
        <div className="rounded-[28px] border border-rule/80 bg-surface p-10 text-center">
          <ShieldCheck
            className="mx-auto h-8 w-8 text-primary"
            aria-hidden="true"
          />
          <p className="mt-3 text-base font-semibold text-ink">
            Lixeira vazia
          </p>
          <p className="mt-1 text-sm text-secondary">
            Sessões, pacientes ou profissionais removidos aparecerão aqui com
            prazo de recuperação de 30 dias.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {clinic.deletedItems.map((item) => (
            <li
              key={item.id}
              className="flex flex-col justify-between gap-4 rounded-[24px] border border-rule/80 bg-surface p-5 shadow-subtle sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[0.6875rem] font-semibold uppercase">
                  <span className="rounded-full bg-stone px-2.5 py-0.5 text-ink">
                    {item.entityType === "appointment"
                      ? "Sessão"
                      : item.entityType === "patient"
                        ? "Paciente"
                        : "Profissional"}
                  </span>
                  <span className="tabular-nums text-secondary">
                    Restam {remainingDays(item.expiresAt)} dia(s)
                  </span>
                </div>
                <p className="mt-2 text-sm font-semibold text-ink">
                  {item.label}
                </p>
                <p className="mt-0.5 text-xs text-secondary">
                  {item.detail} Removido por {item.deletedBy}.
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                size="compact"
                onClick={() => {
                  const res = restoreDeletedItem(clinic.id, item.id);
                  setFeedback(res);
                }}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Restaurar com revalidação
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
