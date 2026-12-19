"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AvailabilityGrid } from "@/components/workspace/availability-grid";
import { useWorkspace } from "@/lib/workspace/store";
import type { AvailabilitySlot, Clinic } from "@/lib/workspace/types";

export function ProfessionalCreateForm({ clinic }: { clinic: Clinic }) {
  const router = useRouter();
  const { saveProfessional } = useWorkspace();

  const [name, setName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [contractedHours, setContractedHours] = useState(20);
  const [specialtyIds, setSpecialtyIds] = useState<string[]>(
    clinic.specialties[0] ? [clinic.specialties[0].id] : []
  );
  const [availability, setAvailability] = useState<AvailabilitySlot[]>([]);
  const [error, setError] = useState<string | null>(null);

  const toggleSpec = (id: string) => {
    setSpecialtyIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setError("Informe o nome do profissional.");
      return;
    }
    if (specialtyIds.length === 0) {
      setError("Selecione ao menos uma especialidade.");
      return;
    }
    const id = `prof-${Date.now()}`;
    const res = saveProfessional(clinic.id, {
      id,
      name: name.trim(),
      roleTitle: roleTitle.trim() || "Especialista",
      specialtyIds,
      contractedHoursPerWeek: Math.max(1, contractedHours),
      availability,
      active: true,
    });
    if (res.ok) {
      router.push(`/app/${clinic.id}/professionals/${id}`);
    } else {
      setError(res.message);
    }
  };

  return (
    <div className="mx-auto max-w-[920px] space-y-6">
      <Link
        href={`/app/${clinic.id}/professionals`}
        className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-secondary hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Voltar para profissionais
      </Link>

      <header>
        <h1 className="type-heading-sm text-ink">Novo profissional</h1>
        <p className="mt-1 text-sm text-secondary">
          Cadastre especialidades habilitadas, carga contratada e grade de
          disponibilidade semanal.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-[28px] border border-rule/80 bg-surface p-6 shadow-subtle"
      >
        {error ? (
          <div
            role="alert"
            className="rounded-2xl border border-error/30 bg-[#FDF3F2] px-4 py-3 text-xs font-medium text-error"
          >
            {error}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="space-y-1 text-sm">
            <span className="font-medium text-ink">Nome *</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Profissional 7"
              className="min-h-[44px] w-full rounded-xl border border-control-border bg-canvas px-3 text-ink"
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium text-ink">Função / observação</span>
            <input
              type="text"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              placeholder="Ex.: Fonoaudiologia"
              className="min-h-[44px] w-full rounded-xl border border-control-border bg-canvas px-3 text-ink"
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="font-medium text-ink">Carga contratada (h/sem)</span>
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

        <div>
          <p className="text-sm font-medium text-ink">Especialidades *</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {clinic.specialties.map((spec) => {
              const active = specialtyIds.includes(spec.id);
              return (
                <button
                  key={spec.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleSpec(spec.id)}
                  className={`min-h-[40px] rounded-xl border px-3.5 text-sm font-medium cursor-pointer ${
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

        <div className="border-t border-rule/75 pt-5">
          <p className="mb-3 text-sm font-medium text-ink">
            Disponibilidade semanal
          </p>
          <AvailabilityGrid
            clinic={clinic}
            value={availability}
            onChange={setAvailability}
          />
        </div>

        <div className="flex justify-end border-t border-rule/75 pt-4">
          <Button type="submit" variant="primary" size="md">
            <Check className="h-4 w-4" aria-hidden="true" />
            Cadastrar profissional
          </Button>
        </div>
      </form>
    </div>
  );
}
