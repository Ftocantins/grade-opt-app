"use client";

import Link from "next/link";
import { LogoutButton } from "@/lib/auth/session-boundary";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Building2, Plus } from "lucide-react";
import { GradeLeveLogo } from "@/components/brand/gradeleve-logo";
import { ButtonLink } from "@/components/ui/button";
import { useWorkspace } from "@/lib/workspace/store";
import { CLINIC_SIZE_LABELS, DAY_LABELS } from "@/lib/workspace/types";

export default function ClinicsSelectorPage() {
  const router = useRouter();
  const { clinics, activeRole, switchClinic } = useWorkspace();

  const handleOpen = (clinicId: string) => {
    switchClinic(clinicId);
    const dest = activeRole === "gerente" ? "schedule" : "dashboard";
    router.push(`/app/${clinicId}/${dest}`);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <header className="border-b border-rule/75 bg-surface px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-4">
          <Link href="/" aria-label="GradeLeve — Página inicial">
            <GradeLeveLogo variant="light" />
          </Link>
          <LogoutButton />
          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-secondary hover:bg-stone hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Voltar ao site
          </Link>
        </div>
      </header>

      <main
        id="conteudo-principal"
        className="mx-auto w-full max-w-[1120px] flex-1 px-4 py-12 sm:px-8"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-[0.06em] text-primary uppercase">
              Seletor multi-clínica · dados sintéticos
            </p>
            <h1 className="type-heading-sm mt-1.5 text-ink">
              Escolha a clínica para acessar
            </h1>
            <p className="mt-1.5 text-sm text-secondary">
              O acesso em produção é resolvido no servidor por vínculo
              (membership) ativo. Aqui você pode alternar entre clínicas
              fictícias.
            </p>
          </div>
          <ButtonLink href="/app/clinics/new" variant="primary" size="compact">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Configurar nova clínica
          </ButtonLink>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          {clinics.map((clinic) => {
            const days = clinic.operatingDays
              .map((d) => DAY_LABELS[d])
              .join(", ");
            const shifts = clinic.operatingShifts
              .map(
                (s) =>
                  `${String(s.startHour).padStart(2, "0")}h–${String(s.endHour).padStart(2, "0")}h`
              )
              .join(" · ");
            const isEmpty =
              clinic.patients.length === 0 && clinic.professionals.length === 0;

            return (
              <article
                key={clinic.id}
                className="flex flex-col justify-between rounded-[28px] border border-rule/80 bg-surface p-6 shadow-subtle"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-stage-base text-primary">
                      <Building2 className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="rounded-full bg-stone px-3 py-1 text-xs font-medium text-ink">
                      {activeRole === "gestor" ? "Gestor" : "Gerente"}
                    </span>
                  </div>

                  <h2 className="mt-4 text-lg font-semibold text-ink">
                    {clinic.name}
                  </h2>
                  <p className="mt-1 text-xs text-secondary">{clinic.address}</p>

                  <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-rule/75 pt-4 text-xs">
                    <div>
                      <dt className="text-secondary">Funcionamento</dt>
                      <dd className="mt-0.5 font-medium text-ink">
                        {days} ({shifts})
                      </dd>
                    </div>
                    <div>
                      <dt className="text-secondary">Porte / Estado</dt>
                      <dd className="mt-0.5 font-medium text-ink">
                        {CLINIC_SIZE_LABELS[clinic.sizeBand]} ·{" "}
                        {isEmpty ? "Vazia" : `${clinic.patients.length} pac.`}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleOpen(clinic.id)}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[16px] bg-primary px-4 text-sm font-medium text-canvas transition-colors hover:bg-primary-hover cursor-pointer"
                  >
                    Abrir clínica
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <Link
                    href={`/app/${clinic.id}/schedule`}
                    onClick={() => switchClinic(clinic.id)}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-[16px] border border-ink/25 px-4 text-sm font-medium text-ink hover:bg-stone"
                  >
                    Agenda
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </main>
    </div>
  );
}
