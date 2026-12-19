"use client";

import { useEffect, type ReactNode } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/workspace/app-shell";
import { useWorkspace } from "@/lib/workspace/store";

export default function ClinicWorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  const params = useParams<{ clinicId: string }>();
  const clinicId = params?.clinicId ?? "";
  const { getClinicById, switchClinic, hydrated } = useWorkspace();
  const clinic = getClinicById(clinicId);

  useEffect(() => {
    if (clinic) {
      switchClinic(clinic.id);
    }
  }, [clinic, switchClinic]);

  if (!hydrated) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas px-4 text-sm text-secondary">
        Carregando clínica...
      </div>
    );
  }

  if (!clinic) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-canvas px-4 text-center">
        <h1 className="type-heading-sm text-ink">Clínica não encontrada</h1>
        <p className="max-w-md text-sm text-secondary">
          O identificador informado não existe neste conjunto de dados
          sintéticos. Selecione uma clínica disponível para continuar.
        </p>
        <Link
          href="/app/clinics"
          className="inline-flex min-h-[44px] items-center rounded-2xl bg-primary px-5 text-sm font-medium text-canvas hover:bg-primary-hover"
        >
          Voltar ao seletor de clínicas
        </Link>
      </div>
    );
  }

  return <AppShell clinic={clinic}>{children}</AppShell>;
}
