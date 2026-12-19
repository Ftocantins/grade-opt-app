"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { Clinic } from "@/lib/workspace/types";
import { SettingsTabs } from "./settings-tabs";

export function AuditLogView({ clinic }: { clinic: Clinic }) {
  const [originFilter, setOriginFilter] = useState<
    "all" | "Manual" | "Motor" | "IA"
  >("all");
  const [query, setQuery] = useState("");

  const events = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clinic.auditLog.filter((ev) => {
      if (originFilter !== "all" && ev.origin !== originFilter) return false;
      if (
        q &&
        !ev.action.toLowerCase().includes(q) &&
        !ev.detail.toLowerCase().includes(q) &&
        !ev.actor.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [clinic.auditLog, originFilter, query]);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold tracking-[0.06em] text-primary uppercase">
          Rastreabilidade · D16
        </p>
        <h1 className="type-heading-sm mt-1 text-ink">Trilha de auditoria</h1>
        <p className="mt-1 text-sm text-secondary">
          Registro cronológico de decisões, versões da agenda, aprovações e
          origem da operação (separado de desfazer local).
        </p>
      </header>

      <SettingsTabs clinicId={clinic.id} />

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-rule/80 bg-surface p-3.5">
        <div className="relative min-w-[220px] flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-secondary"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar por ação, autor ou detalhe..."
            aria-label="Filtrar trilha de auditoria"
            className="min-h-[40px] w-full rounded-xl border border-rule bg-canvas pl-9 pr-3 text-sm text-ink"
          />
        </div>

        <select
          aria-label="Filtrar por origem"
          value={originFilter}
          onChange={(e) =>
            setOriginFilter(
              e.target.value as "all" | "Manual" | "Motor" | "IA"
            )
          }
          className="min-h-[40px] rounded-xl border border-rule bg-canvas px-3 text-sm text-ink"
        >
          <option value="all">Todas origens</option>
          <option value="Manual">Manual</option>
          <option value="Motor">Motor</option>
          <option value="IA">IA</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-[28px] border border-rule/80 bg-surface shadow-subtle">
        <table className="w-full min-w-[680px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-rule/80 bg-stone/55 font-semibold tracking-[0.04em] text-secondary uppercase">
              <th className="px-5 py-3.5">Data / Hora</th>
              <th className="px-5 py-3.5">Autor</th>
              <th className="px-5 py-3.5">Origem</th>
              <th className="px-5 py-3.5">Ação e detalhe</th>
              <th className="px-5 py-3.5">Versão</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-rule/70">
            {events.map((ev) => (
              <tr key={ev.id}>
                <td className="tabular-nums whitespace-nowrap px-5 py-3.5 text-secondary">
                  {new Date(ev.timestamp).toLocaleString("pt-BR")}
                </td>
                <td className="px-5 py-3.5 font-medium text-ink">{ev.actor}</td>
                <td className="px-5 py-3.5">
                  <span className="rounded-full bg-stone px-2.5 py-0.5 font-semibold text-ink">
                    {ev.origin}
                  </span>
                </td>
                <td className="px-5 py-3.5">
                  <p className="font-semibold text-ink">{ev.action}</p>
                  <p className="mt-0.5 text-secondary">{ev.detail}</p>
                </td>
                <td className="tabular-nums px-5 py-3.5 font-mono text-primary">
                  {ev.version}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
