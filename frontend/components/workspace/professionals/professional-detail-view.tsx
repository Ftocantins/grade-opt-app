"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Calendar, Check, Trash2 } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { AvailabilityGrid } from "@/components/workspace/availability-grid";
import { useWorkspace } from "@/lib/workspace/store";
import {
  DAY_FULL_LABELS,
  formatHourSlot,
  type Clinic,
  type Professional,
} from "@/lib/workspace/types";

type TabKey = "perfil" | "disponibilidade" | "agenda";

export function ProfessionalDetailView({
  clinic,
  professional,
}: {
  clinic: Clinic;
  professional: Professional;
}) {
  const router = useRouter();
  const { saveProfessional, softDeleteProfessional } = useWorkspace();

  const [tab, setTab] = useState<TabKey>("perfil");
  const [name, setName] = useState(professional.name);
  const [roleTitle, setRoleTitle] = useState(professional.roleTitle);
  const [contractedHours, setContractedHours] = useState(
    professional.contractedHoursPerWeek
  );
  const [specialtyIds, setSpecialtyIds] = useState<string[]>(
    professional.specialtyIds
  );
  const [availability, setAvailability] = useState(professional.availability);
  const [feedback, setFeedback] = useState<string | null>(null);

  const sessions = clinic.appointments.filter(
    (a) => a.professionalId === professional.id
  );
  const linkedPatients = clinic.careLinks
    .filter((l) => l.professionalId === professional.id)
    .map((l) => clinic.patients.find((p) => p.id === l.patientId))
    .filter(Boolean);

  const toggleSpecialty = (specId: string) => {
    setSpecialtyIds((prev) =>
      prev.includes(specId)
        ? prev.filter((id) => id !== specId)
        : [...prev, specId]
    );
  };

  const handleSave = () => {
    const res = saveProfessional(clinic.id, {
      ...professional,
      name: name.trim(),
      roleTitle: roleTitle.trim() || "Terapeuta",
      contractedHoursPerWeek: Math.max(1, contractedHours),
      specialtyIds:
        specialtyIds.length > 0 ? specialtyIds : professional.specialtyIds,
      availability,
    });
    setFeedback(res.message);
  };

  const handleDelete = () => {
    softDeleteProfessional(clinic.id, professional.id);
    router.push(`/app/${clinic.id}/professionals`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/app/${clinic.id}/professionals`}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-secondary hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar para profissionais
        </Link>

        <div className="flex flex-wrap gap-2">
          <ButtonLink
            href={`/app/${clinic.id}/schedule?view=profissional&entity=${professional.id}`}
            variant="outline"
            size="compact"
          >
            <Calendar className="h-4 w-4" aria-hidden="true" />
            Ver na agenda
          </ButtonLink>
          <Button variant="primary" size="compact" onClick={handleSave}>
            <Check className="h-4 w-4" aria-hidden="true" />
            Salvar alterações
          </Button>
        </div>
      </div>

      <header className="rounded-[28px] border border-rule/80 bg-surface p-6 shadow-subtle">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.06em] text-primary uppercase">
              Ficha central do profissional
            </p>
            <h1 className="type-heading-sm mt-1 text-ink">
              {professional.name}
            </h1>
            <p className="mt-1 text-xs text-secondary">
              {roleTitle} · {contractedHours} h/sem contratadas ·{" "}
              {availability.length} h disponíveis declaradas ·{" "}
              {linkedPatients.length} vínculo(s)
            </p>
          </div>

          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-error/30 px-3 text-xs font-medium text-error hover:bg-[#FDF3F2] cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Mover para lixeira (30d)
          </button>
        </div>

        {feedback ? (
          <div
            role="status"
            className="mt-4 rounded-xl border border-success/30 bg-stage-base/60 px-4 py-2.5 text-xs font-medium text-ink"
          >
            {feedback}
          </div>
        ) : null}

        <div
          role="tablist"
          aria-label="Seções da ficha do profissional"
          className="mt-6 flex gap-1 overflow-x-auto border-b border-rule/75"
        >
          {(
            [
              ["perfil", "Perfil e especialidades"],
              ["disponibilidade", "Disponibilidade"],
              ["agenda", "Agenda e vínculos"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={`relative min-h-[42px] shrink-0 px-4 text-sm font-medium cursor-pointer ${
                tab === key ? "text-primary" : "text-secondary hover:text-ink"
              }`}
            >
              {label}
              {tab === key ? (
                <span
                  aria-hidden="true"
                  className="absolute right-2 bottom-0 left-2 border-b-[3px] border-primary"
                />
              ) : null}
            </button>
          ))}
        </div>
      </header>

      <section className="rounded-[28px] border border-rule/80 bg-surface p-6 shadow-subtle">
        {tab === "perfil" ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="space-y-1 text-sm">
                <span className="font-medium text-ink">Nome</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-control-border bg-canvas px-3 text-ink"
                />
              </label>
              <label className="space-y-1 text-sm">
                <span className="font-medium text-ink">Função / título</span>
                <input
                  type="text"
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-control-border bg-canvas px-3 text-ink"
                />
              </label>
              <label className="space-y-1 text-sm">
                <span className="font-medium text-ink">
                  Carga contratada (h/sem)
                </span>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={contractedHours}
                  onChange={(e) => setContractedHours(Number(e.target.value))}
                  className="tabular-nums min-h-[44px] w-full rounded-xl border border-control-border bg-canvas px-3 text-ink"
                />
              </label>
            </div>

            <div className="border-t border-rule/75 pt-5">
              <h2 className="text-base font-semibold text-ink">
                Habilitações por especialidade
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {clinic.specialties.map((spec) => {
                  const active = specialtyIds.includes(spec.id);
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleSpecialty(spec.id)}
                      className={`min-h-[40px] rounded-xl border px-3.5 text-sm font-medium transition-colors cursor-pointer ${
                        active
                          ? "border-primary bg-primary text-canvas"
                          : "border-rule bg-canvas text-ink hover:bg-stone"
                      }`}
                    >
                      {spec.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}

        {tab === "disponibilidade" ? (
          <AvailabilityGrid
            clinic={clinic}
            value={availability}
            onChange={setAvailability}
            label={`Disponibilidade de ${professional.name}`}
          />
        ) : null}

        {tab === "agenda" ? (
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Sessões na grade ({clinic.scheduleVersion.version})
              </h2>
              {sessions.length === 0 ? (
                <p className="mt-2 rounded-2xl bg-stone/60 p-4 text-xs text-secondary">
                  Nenhuma sessão alocada para este profissional.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {sessions.map((apt) => {
                    const pat = clinic.patients.find(
                      (p) => p.id === apt.patientId
                    );
                    const spec = clinic.specialties.find(
                      (s) => s.id === apt.specialtyId
                    );
                    return (
                      <li
                        key={apt.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rule bg-canvas px-4 py-3 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-ink">
                            {DAY_FULL_LABELS[apt.day]},{" "}
                            {formatHourSlot(apt.hour)} · {pat?.name}
                          </p>
                          <p className="text-xs text-secondary">
                            {spec?.name} ·{" "}
                            {apt.kind === "proposal"
                              ? "Proposta em revisão"
                              : "Agendado"}
                          </p>
                        </div>
                        <Link
                          href={`/app/${clinic.id}/schedule?view=profissional&entity=${professional.id}&focus=${apt.id}`}
                          className="text-xs font-semibold text-primary underline underline-offset-4"
                        >
                          Ver na agenda
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
