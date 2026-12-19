"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/lib/workspace/store";
import {
  CLINIC_SIZE_LABELS,
  DAY_LABELS,
  type Clinic,
  type ClinicSizeBand,
  type DayOfWeek,
  type SpecialtyTint,
} from "@/lib/workspace/types";
import { SettingsTabs } from "./settings-tabs";

const ALL_DAYS: DayOfWeek[] = [0, 1, 2, 3, 4, 5, 6];
const TINTS: Array<{ value: SpecialtyTint; label: string }> = [
  { value: "honeydew", label: "Verde claro" },
  { value: "soft-blue", label: "Azul suave" },
  { value: "lavender", label: "Lavanda" },
  { value: "apricot", label: "Damasco suave" },
  { value: "sage", label: "Sálvia" },
];

export function ClinicSettingsView({ clinic }: { clinic: Clinic }) {
  const { updateClinicSettings, addClinicSpecialty } = useWorkspace();

  const [name, setName] = useState(clinic.name);
  const [address, setAddress] = useState(clinic.address);
  const [contactEmail, setContactEmail] = useState(clinic.contactEmail);
  const [sizeBand, setSizeBand] = useState<ClinicSizeBand>(clinic.sizeBand);
  const [operatingDays, setOperatingDays] = useState<DayOfWeek[]>(
    clinic.operatingDays
  );
  const [newSpecName, setNewSpecName] = useState("");
  const [newSpecTint, setNewSpecTint] = useState<SpecialtyTint>("sage");
  const [feedback, setFeedback] = useState<string | null>(null);

  const toggleDay = (day: DayOfWeek) => {
    setOperatingDays((prev) =>
      prev.includes(day)
        ? prev.filter((d) => d !== day)
        : [...prev, day].sort((a, b) => a - b)
    );
  };

  const handleSave = (event: FormEvent) => {
    event.preventDefault();
    if (operatingDays.length === 0) {
      setFeedback("Mantenha ao menos um dia de funcionamento ativo.");
      return;
    }
    const res = updateClinicSettings(clinic.id, {
      name: name.trim() || clinic.name,
      address: address.trim(),
      contactEmail: contactEmail.trim(),
      sizeBand,
      operatingDays,
    });
    setFeedback(res.message);
  };

  const handleAddSpec = (event: FormEvent) => {
    event.preventDefault();
    const res = addClinicSpecialty(clinic.id, {
      name: newSpecName,
      shortName: newSpecName.trim().slice(0, 6),
      tint: newSpecTint,
    });
    setFeedback(res.message);
    if (res.ok) setNewSpecName("");
  };

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold tracking-[0.06em] text-primary uppercase">
          Gestão da clínica
        </p>
        <h1 className="type-heading-sm mt-1 text-ink">Configurações</h1>
      </header>

      <SettingsTabs clinicId={clinic.id} />

      {feedback ? (
        <div
          role="status"
          className="rounded-2xl border border-primary/25 bg-stage-base/60 px-4 py-3 text-xs font-medium text-ink"
        >
          {feedback}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-[28px] border border-rule/80 bg-surface p-6 shadow-subtle"
        >
          <h2 className="text-base font-semibold text-ink">
            Dados institucionais e dias de atendimento
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="space-y-1 text-sm sm:col-span-2">
              <span className="font-medium text-ink">Nome da clínica</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-control-border bg-canvas px-3 text-ink"
              />
            </label>
            <label className="space-y-1 text-sm sm:col-span-2">
              <span className="font-medium text-ink">Endereço</span>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-control-border bg-canvas px-3 text-ink"
              />
            </label>
            <label className="space-y-1 text-sm">
              <span className="font-medium text-ink">E-mail de contato</span>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-control-border bg-canvas px-3 text-ink"
              />
            </label>
            <label className="space-y-1 text-sm">
              <span className="font-medium text-ink">Porte estimado</span>
              <select
                value={sizeBand}
                onChange={(e) =>
                  setSizeBand(e.target.value as ClinicSizeBand)
                }
                className="min-h-[44px] w-full rounded-xl border border-control-border bg-canvas px-3 text-ink"
              >
                {(Object.keys(CLINIC_SIZE_LABELS) as ClinicSizeBand[]).map(
                  (band) => (
                    <option key={band} value={band}>
                      {CLINIC_SIZE_LABELS[band]}
                    </option>
                  )
                )}
              </select>
            </label>
          </div>

          <div className="space-y-2 border-t border-rule/75 pt-4">
            <p className="text-sm font-medium text-ink">Dias ativos na grade</p>
            <div className="flex flex-wrap gap-2">
              {ALL_DAYS.map((day) => {
                const active = operatingDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleDay(day)}
                    className={`min-h-[40px] min-w-[52px] rounded-xl border px-3 text-xs font-semibold cursor-pointer ${
                      active
                        ? "border-primary bg-primary text-canvas"
                        : "border-rule bg-canvas text-ink hover:bg-stone"
                    }`}
                  >
                    {DAY_LABELS[day]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" variant="primary" size="compact">
              <Check className="h-4 w-4" aria-hidden="true" />
              Salvar alterações
            </Button>
          </div>
        </form>

        <section className="space-y-4 rounded-[28px] border border-rule/80 bg-surface p-6 shadow-subtle">
          <div>
            <h2 className="text-base font-semibold text-ink">
              Catálogo de especialidades ({clinic.specialties.length})
            </h2>
            <p className="mt-1 text-xs text-secondary">
              Configurável por clínica — cada especialidade aparece com rótulo
              explícito na agenda.
            </p>
          </div>

          <ul className="space-y-2">
            {clinic.specialties.map((spec) => (
              <li
                key={spec.id}
                className="flex items-center justify-between rounded-xl border border-rule bg-canvas px-3.5 py-2.5 text-sm"
              >
                <span className="font-medium text-ink">{spec.name}</span>
                <span className="text-xs text-secondary">{spec.shortName}</span>
              </li>
            ))}
          </ul>

          <form
            onSubmit={handleAddSpec}
            className="space-y-3 border-t border-rule/75 pt-4"
          >
            <p className="text-xs font-semibold text-ink">
              Adicionar especialidade
            </p>
            <input
              type="text"
              value={newSpecName}
              onChange={(e) => setNewSpecName(e.target.value)}
              placeholder="Ex.: Musicoterapia"
              aria-label="Nome da nova especialidade"
              className="min-h-[40px] w-full rounded-xl border border-control-border bg-canvas px-3 text-sm text-ink"
            />
            <select
              aria-label="Cor ilustrativa da especialidade"
              value={newSpecTint}
              onChange={(e) => setNewSpecTint(e.target.value as SpecialtyTint)}
              className="min-h-[40px] w-full rounded-xl border border-control-border bg-canvas px-3 text-sm text-ink"
            >
              {TINTS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            <Button
              type="submit"
              variant="outline"
              size="compact"
              className="w-full"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Adicionar ao catálogo
            </Button>
          </form>
        </section>
      </div>
    </div>
  );
}
