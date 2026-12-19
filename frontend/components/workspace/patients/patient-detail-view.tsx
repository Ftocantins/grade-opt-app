"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Check,
  Link2,
  Plus,
  Trash2,
} from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { AvailabilityGrid } from "@/components/workspace/availability-grid";
import { useWorkspace } from "@/lib/workspace/store";
import {
  DAY_FULL_LABELS,
  formatHourSlot,
  type Clinic,
  type Patient,
  type TherapyRequirement,
} from "@/lib/workspace/types";

type TabKey = "resumo" | "disponibilidade" | "vinculos" | "agenda";

export function PatientDetailView({
  clinic,
  patient,
}: {
  clinic: Clinic;
  patient: Patient;
}) {
  const router = useRouter();
  const { savePatient, softDeletePatient, upsertCareLink, removeCareLink } =
    useWorkspace();

  const [tab, setTab] = useState<TabKey>("resumo");
  const [name, setName] = useState(patient.name);
  const [preferredName, setPreferredName] = useState(
    patient.preferredName ?? ""
  );
  const [guardianName, setGuardianName] = useState(patient.guardianName ?? "");
  const [contactInfo, setContactInfo] = useState(patient.contactInfo ?? "");
  const [requirements, setRequirements] = useState<TherapyRequirement[]>(
    patient.requirements
  );
  const [availability, setAvailability] = useState(patient.availability);
  const [feedback, setFeedback] = useState<string | null>(null);

  // CareLink form state
  const [linkSpecId, setLinkSpecId] = useState(
    clinic.specialties[0]?.id ?? ""
  );
  const [linkProfId, setLinkProfId] = useState(
    clinic.professionals[0]?.id ?? ""
  );

  const patientLinks = clinic.careLinks.filter(
    (l) => l.patientId === patient.id
  );
  const patientSessions = clinic.appointments.filter(
    (a) => a.patientId === patient.id
  );

  const handleSave = () => {
    const res = savePatient(clinic.id, {
      ...patient,
      name: name.trim(),
      preferredName: preferredName.trim() || undefined,
      guardianName: guardianName.trim() || undefined,
      contactInfo: contactInfo.trim() || undefined,
      requirements: requirements.filter((r) => r.hoursPerWeek > 0),
      availability,
    });
    setFeedback(res.message);
  };

  const handleDelete = () => {
    softDeletePatient(clinic.id, patient.id);
    router.push(`/app/${clinic.id}/patients`);
  };

  const toggleRequirement = (specId: string, hours: number) => {
    setRequirements((prev) => {
      const exists = prev.some((r) => r.specialtyId === specId);
      if (hours <= 0) return prev.filter((r) => r.specialtyId !== specId);
      if (exists) {
        return prev.map((r) =>
          r.specialtyId === specId ? { ...r, hoursPerWeek: hours } : r
        );
      }
      return [...prev, { specialtyId: specId, hoursPerWeek: hours }];
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/app/${clinic.id}/patients`}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-secondary hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar para pacientes
        </Link>

        <div className="flex flex-wrap gap-2">
          <ButtonLink
            href={`/app/${clinic.id}/schedule?view=paciente&entity=${patient.id}`}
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
              Ficha central do paciente
            </p>
            <h1 className="type-heading-sm mt-1 text-ink">{patient.name}</h1>
            <p className="mt-1 text-xs text-secondary">
              {requirements.reduce((s, r) => s + r.hoursPerWeek, 0)} h/semana
              solicitadas · {availability.length} h de disponibilidade ·{" "}
              {patientLinks.length} vínculo(s)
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

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Seções da ficha do paciente"
          className="mt-6 flex gap-1 overflow-x-auto border-b border-rule/75"
        >
          {(
            [
              ["resumo", "Resumo e terapias"],
              ["disponibilidade", "Disponibilidade"],
              ["vinculos", "Vínculos obrigatórios"],
              ["agenda", "Agenda do paciente"],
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
        {tab === "resumo" ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                <span className="font-medium text-ink">Nome preferido</span>
                <input
                  type="text"
                  value={preferredName}
                  onChange={(e) => setPreferredName(e.target.value)}
                  placeholder="Opcional"
                  className="min-h-[44px] w-full rounded-xl border border-control-border bg-canvas px-3 text-ink"
                />
              </label>
              <label className="space-y-1 text-sm">
                <span className="font-medium text-ink">Responsável</span>
                <input
                  type="text"
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  placeholder="Opcional"
                  className="min-h-[44px] w-full rounded-xl border border-control-border bg-canvas px-3 text-ink"
                />
              </label>
              <label className="space-y-1 text-sm">
                <span className="font-medium text-ink">Contato autorizado</span>
                <input
                  type="text"
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  placeholder="E-mail ou telefone"
                  className="min-h-[44px] w-full rounded-xl border border-control-border bg-canvas px-3 text-ink"
                />
              </label>
            </div>

            <div className="border-t border-rule/75 pt-5">
              <h2 className="text-base font-semibold text-ink">
                Demanda semanal por especialidade
              </h2>
              <p className="mt-1 text-xs text-secondary">
                Ajuste as horas semanais solicitadas (0 para remover).
              </p>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {clinic.specialties.map((spec) => {
                  const current =
                    requirements.find((r) => r.specialtyId === spec.id)
                      ?.hoursPerWeek ?? 0;
                  return (
                    <div
                      key={spec.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-rule bg-canvas p-3.5"
                    >
                      <span className="text-sm font-medium text-ink">
                        {spec.name}
                      </span>
                      <select
                        aria-label={`Horas semanais de ${spec.name}`}
                        value={current}
                        onChange={(e) =>
                          toggleRequirement(spec.id, Number(e.target.value))
                        }
                        className="min-h-[38px] rounded-xl border border-control-border bg-surface px-2.5 text-sm text-ink"
                      >
                        {[0, 1, 2, 3, 4, 5, 6].map((h) => (
                          <option key={h} value={h}>
                            {h === 0 ? "Não requer" : `${h} h/sem`}
                          </option>
                        ))}
                      </select>
                    </div>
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
            label={`Disponibilidade semanal de ${patient.name}`}
          />
        ) : null}

        {tab === "vinculos" ? (
          <div className="space-y-5">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Vínculos terapêuticos obrigatórios
              </h2>
              <p className="mt-1 text-xs text-secondary">
                Vínculos preservam a continuidade do cuidado: o motor e o
                validador impedem trocas inadvertidas de terapeuta.
              </p>
            </div>

            {patientLinks.length === 0 ? (
              <p className="rounded-2xl bg-stone/60 p-4 text-xs text-secondary">
                Nenhum vínculo obrigatório definido para este paciente.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {patientLinks.map((link) => {
                  const spec = clinic.specialties.find(
                    (s) => s.id === link.specialtyId
                  );
                  const prof = clinic.professionals.find(
                    (p) => p.id === link.professionalId
                  );
                  return (
                    <li
                      key={link.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-stage-base/45 px-4 py-3 text-sm"
                    >
                      <span className="inline-flex items-center gap-2 font-medium text-ink">
                        <Link2 className="h-4 w-4 text-primary" aria-hidden="true" />
                        {spec?.name} → {prof?.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeCareLink(clinic.id, link.id)}
                        className="text-xs font-medium text-error hover:underline cursor-pointer"
                      >
                        Remover vínculo
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {clinic.professionals.length > 0 ? (
              <div className="flex flex-wrap items-end gap-3 border-t border-rule/75 pt-4">
                <label className="space-y-1 text-xs">
                  <span className="text-secondary">Especialidade</span>
                  <select
                    value={linkSpecId}
                    onChange={(e) => setLinkSpecId(e.target.value)}
                    className="min-h-[40px] rounded-xl border border-control-border bg-canvas px-3 text-sm text-ink"
                  >
                    {clinic.specialties.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs">
                  <span className="text-secondary">Profissional vinculado</span>
                  <select
                    value={linkProfId}
                    onChange={(e) => setLinkProfId(e.target.value)}
                    className="min-h-[40px] rounded-xl border border-control-border bg-canvas px-3 text-sm text-ink"
                  >
                    {clinic.professionals.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.roleTitle})
                      </option>
                    ))}
                  </select>
                </label>

                <Button
                  type="button"
                  variant="outline"
                  size="compact"
                  onClick={() => {
                    const res = upsertCareLink(clinic.id, {
                      patientId: patient.id,
                      specialtyId: linkSpecId,
                      professionalId: linkProfId,
                      mandatory: true,
                    });
                    setFeedback(res.message);
                  }}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Definir vínculo
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}

        {tab === "agenda" ? (
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-ink">
              Sessões registradas na grade atual ({clinic.scheduleVersion.version})
            </h2>
            {patientSessions.length === 0 ? (
              <p className="rounded-2xl bg-stone/60 p-4 text-xs text-secondary">
                Nenhuma sessão agendada ou proposta para este paciente.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {patientSessions.map((apt) => {
                  const spec = clinic.specialties.find(
                    (s) => s.id === apt.specialtyId
                  );
                  const prof = clinic.professionals.find(
                    (p) => p.id === apt.professionalId
                  );
                  return (
                    <li
                      key={apt.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rule bg-canvas px-4 py-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-ink">
                          {DAY_FULL_LABELS[apt.day]}, {formatHourSlot(apt.hour)}{" "}
                          · {spec?.name}
                        </p>
                        <p className="text-xs text-secondary">
                          {prof?.name} ·{" "}
                          {apt.kind === "proposal"
                            ? "Proposta em revisão"
                            : "Agendado"}
                        </p>
                      </div>
                      <Link
                        href={`/app/${clinic.id}/schedule?view=paciente&entity=${patient.id}&focus=${apt.id}`}
                        className="text-xs font-semibold text-primary underline underline-offset-4"
                      >
                        Abrir na agenda
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ) : null}
      </section>
    </div>
  );
}
