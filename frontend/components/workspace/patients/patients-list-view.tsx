"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Calendar, Link2, Plus, Search } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import type { Clinic } from "@/lib/workspace/types";

export function PatientsListView({ clinic }: { clinic: Clinic }) {
  const [query, setQuery] = useState("");
  const [specialtyFilter, setSpecialtyFilter] = useState("all");
  const [demandFilter, setDemandFilter] = useState<"all" | "unmet">("all");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clinic.patients
      .map((pat) => {
        const requested = pat.requirements.reduce(
          (sum, r) => sum + r.hoursPerWeek,
          0
        );
        const scheduled = clinic.appointments
          .filter((a) => a.patientId === pat.id && a.kind === "scheduled")
          .reduce((sum, a) => sum + a.durationHours, 0);
        const proposals = clinic.appointments.filter(
          (a) => a.patientId === pat.id && a.kind === "proposal"
        ).length;
        const links = clinic.careLinks.filter(
          (l) => l.patientId === pat.id && l.mandatory
        ).length;
        return {
          patient: pat,
          requested,
          scheduled,
          unmet: Math.max(0, requested - scheduled),
          proposals,
          links,
        };
      })
      .filter((row) => {
        if (q && !row.patient.name.toLowerCase().includes(q)) return false;
        if (
          specialtyFilter !== "all" &&
          !row.patient.requirements.some((r) => r.specialtyId === specialtyFilter)
        ) {
          return false;
        }
        if (demandFilter === "unmet" && row.unmet === 0) return false;
        return true;
      });
  }, [clinic, query, specialtyFilter, demandFilter]);

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-[0.06em] text-primary uppercase">
            Cadastros · {clinic.patients.length} paciente(s)
          </p>
          <h1 className="type-heading-sm mt-1 text-ink">Pacientes</h1>
          <p className="mt-1 text-sm text-secondary">
            Acompanhe demanda semanal, horas agendadas, vínculos terapêuticos e
            disponibilidade declarada.
          </p>
        </div>

        <ButtonLink
          href={`/app/${clinic.id}/patients/new`}
          variant="primary"
          size="compact"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Novo paciente
        </ButtonLink>
      </header>

      {/* Filter bar */}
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
            placeholder="Buscar paciente por nome..."
            aria-label="Buscar paciente"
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

        <select
          aria-label="Filtrar por demanda"
          value={demandFilter}
          onChange={(e) => setDemandFilter(e.target.value as "all" | "unmet")}
          className="min-h-[40px] rounded-xl border border-rule bg-canvas px-3 text-sm text-ink"
        >
          <option value="all">Todos os pacientes</option>
          <option value="unmet">Com demanda não atendida</option>
        </select>
      </div>

      {/* Table */}
      {rows.length === 0 ? (
        <div className="rounded-[28px] border border-rule/80 bg-surface p-10 text-center">
          <p className="text-base font-semibold text-ink">
            Nenhum paciente encontrado
          </p>
          <p className="mt-1.5 text-sm text-secondary">
            Ajuste os filtros ou cadastre um novo paciente por texto (IA) ou
            formulário manual.
          </p>
          <div className="mt-5">
            <ButtonLink
              href={`/app/${clinic.id}/patients/new`}
              variant="primary"
              size="compact"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Cadastrar paciente
            </ButtonLink>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[28px] border border-rule/80 bg-surface shadow-subtle">
          <table className="w-full min-w-[700px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-rule/80 bg-stone/55 text-xs font-semibold tracking-[0.04em] text-secondary uppercase">
                <th className="px-5 py-3.5">Paciente</th>
                <th className="px-5 py-3.5">Terapias solicitadas</th>
                <th className="px-5 py-3.5">Carga semanal</th>
                <th className="px-5 py-3.5">Vínculos</th>
                <th className="px-5 py-3.5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule/70">
              {rows.map(({ patient, requested, scheduled, unmet, proposals, links }) => (
                <tr key={patient.id} className="hover:bg-canvas/70">
                  <td className="px-5 py-4">
                    <Link
                      href={`/app/${clinic.id}/patients/${patient.id}`}
                      className="font-semibold text-ink hover:text-primary hover:underline"
                    >
                      {patient.name}
                    </Link>
                    <p className="text-xs text-secondary">
                      {patient.availability.length} h de disponibilidade declarada
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-1.5">
                      {patient.requirements.map((req) => {
                        const spec = clinic.specialties.find(
                          (s) => s.id === req.specialtyId
                        );
                        return (
                          <span
                            key={req.specialtyId}
                            className="rounded-full bg-stone px-2.5 py-0.5 text-xs font-medium text-ink"
                          >
                            {spec?.name ?? req.specialtyId} · {req.hoursPerWeek}h
                          </span>
                        );
                      })}
                    </div>
                  </td>
                  <td className="tabular-nums px-5 py-4">
                    <p className="font-medium text-ink">
                      {scheduled} h / {requested} h
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1.5 text-[0.6875rem]">
                      {unmet > 0 ? (
                        <span className="rounded-full bg-warning/15 px-2 py-0.5 font-semibold text-warning">
                          Faltam {unmet} h
                        </span>
                      ) : (
                        <span className="rounded-full bg-stage-base px-2 py-0.5 font-semibold text-primary">
                          Atendido
                        </span>
                      )}
                      {proposals > 0 ? (
                        <span className="rounded-full bg-stone px-2 py-0.5 font-medium text-secondary">
                          +{proposals} proposta(s)
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    {links > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-stage-base px-2.5 py-0.5 text-xs font-medium text-primary">
                        <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {links} obrigatório(s)
                      </span>
                    ) : (
                      <span className="text-xs text-secondary">Flexível</span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        href={`/app/${clinic.id}/schedule?view=paciente&entity=${patient.id}`}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-rule bg-canvas px-2.5 text-xs font-medium text-ink hover:bg-stone"
                      >
                        <Calendar className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                        Agenda
                      </Link>
                      <Link
                        href={`/app/${clinic.id}/patients/${patient.id}`}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-stage-base px-3 text-xs font-semibold text-primary hover:bg-mint/60"
                      >
                        Ficha
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
