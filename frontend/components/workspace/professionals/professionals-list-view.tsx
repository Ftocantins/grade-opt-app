"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Calendar, Plus, Search } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import type { Clinic } from "@/lib/workspace/types";

export function ProfessionalsListView({ clinic }: { clinic: Clinic }) {
  const [query, setQuery] = useState("");
  const [specialtyFilter, setSpecialtyFilter] = useState("all");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clinic.professionals
      .map((prof) => {
        const scheduled = clinic.appointments
          .filter((a) => a.professionalId === prof.id && a.kind === "scheduled")
          .reduce((sum, a) => sum + a.durationHours, 0);
        const available = Math.min(
          prof.availability.length,
          prof.contractedHoursPerWeek
        );
        const remaining = Math.max(0, available - scheduled);
        const linkedPatients = clinic.careLinks.filter(
          (l) => l.professionalId === prof.id && l.mandatory
        ).length;
        return {
          professional: prof,
          scheduled,
          available,
          remaining,
          linkedPatients,
        };
      })
      .filter((row) => {
        if (q && !row.professional.name.toLowerCase().includes(q)) return false;
        if (
          specialtyFilter !== "all" &&
          !row.professional.specialtyIds.includes(specialtyFilter)
        ) {
          return false;
        }
        return true;
      });
  }, [clinic, query, specialtyFilter]);

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-[0.06em] text-primary uppercase">
            Equipe clínica · {clinic.professionals.length} profissional(is)
          </p>
          <h1 className="type-heading-sm mt-1 text-ink">Profissionais</h1>
          <p className="mt-1 text-sm text-secondary">
            Compare carga contratada, disponibilidade semanal, sessões agendadas
            e capacidade remanescente.
          </p>
        </div>

        <ButtonLink
          href={`/app/${clinic.id}/professionals/new`}
          variant="primary"
          size="compact"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Novo profissional
        </ButtonLink>
      </header>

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
            placeholder="Buscar profissional..."
            aria-label="Buscar profissional"
            className="min-h-[40px] w-full rounded-xl border border-rule bg-canvas pl-9 pr-3 text-sm text-ink placeholder:text-secondary/65"
          />
        </div>

        <select
          aria-label="Filtrar por especialidade"
          value={specialtyFilter}
          onChange={(e) => setSpecialtyFilter(e.target.value)}
          className="min-h-[40px] rounded-xl border border-rule bg-canvas px-3 text-sm text-ink"
        >
          <option value="all">Todas especialidades</option>
          {clinic.specialties.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-[28px] border border-rule/80 bg-surface p-10 text-center">
          <p className="text-base font-semibold text-ink">
            Nenhum profissional encontrado
          </p>
          <p className="mt-1.5 text-sm text-secondary">
            Cadastre profissionais com suas especialidades e disponibilidade
            semanal para liberar a otimização da agenda.
          </p>
          <div className="mt-5">
            <ButtonLink
              href={`/app/${clinic.id}/professionals/new`}
              variant="primary"
              size="compact"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Cadastrar profissional
            </ButtonLink>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[28px] border border-rule/80 bg-surface shadow-subtle">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-rule/80 bg-stone/55 text-xs font-semibold tracking-[0.04em] text-secondary uppercase">
                <th className="px-5 py-3.5">Profissional</th>
                <th className="px-5 py-3.5">Especialidades</th>
                <th className="px-5 py-3.5">Carga (Contrat. / Agend. / Livre)</th>
                <th className="px-5 py-3.5">Vínculos</th>
                <th className="px-5 py-3.5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule/70">
              {rows.map(
                ({
                  professional,
                  scheduled,
                  available,
                  remaining,
                  linkedPatients,
                }) => (
                  <tr key={professional.id} className="hover:bg-canvas/70">
                    <td className="px-5 py-4">
                      <Link
                        href={`/app/${clinic.id}/professionals/${professional.id}`}
                        className="font-semibold text-ink hover:text-primary hover:underline"
                      >
                        {professional.name}
                      </Link>
                      <p className="text-xs text-secondary">
                        {professional.roleTitle}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {professional.specialtyIds.map((specId) => {
                          const spec = clinic.specialties.find(
                            (s) => s.id === specId
                          );
                          return (
                            <span
                              key={specId}
                              className="rounded-full bg-stone px-2.5 py-0.5 text-xs font-medium text-ink"
                            >
                              {spec?.name ?? specId}
                            </span>
                          );
                        })}
                      </div>
                    </td>
                    <td className="tabular-nums px-5 py-4 text-xs">
                      <p className="font-medium text-ink">
                        {professional.contractedHoursPerWeek} h contrat. ·{" "}
                        {scheduled} h agend. ·{" "}
                        <span className="text-primary">{remaining} h livres</span>
                      </p>
                      <p className="mt-0.5 text-secondary">
                        {available} h utilizáveis na semana
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs text-secondary">
                      {linkedPatients > 0
                        ? `${linkedPatients} paciente(s) vinculado(s)`
                        : "Sem vínculos fixos"}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/app/${clinic.id}/schedule?view=profissional&entity=${professional.id}`}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-rule bg-canvas px-2.5 text-xs font-medium text-ink hover:bg-stone"
                        >
                          <Calendar
                            className="h-3.5 w-3.5 text-primary"
                            aria-hidden="true"
                          />
                          Agenda
                        </Link>
                        <Link
                          href={`/app/${clinic.id}/professionals/${professional.id}`}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-stage-base px-3 text-xs font-semibold text-primary hover:bg-mint/60"
                        >
                          Ficha
                          <ArrowRight
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </Link>
                      </div>
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
