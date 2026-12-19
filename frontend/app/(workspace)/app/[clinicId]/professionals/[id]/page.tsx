"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ProfessionalDetailView } from "@/components/workspace/professionals/professional-detail-view";
import { useWorkspace } from "@/lib/workspace/store";

export default function ProfessionalDetailPage() {
  const params = useParams<{ clinicId: string; id: string }>();
  const { getClinicById, activeClinic } = useWorkspace();
  const clinic = getClinicById(params?.clinicId ?? "") ?? activeClinic;
  const professional = clinic.professionals.find((p) => p.id === params?.id);

  if (!professional) {
    return (
      <div className="rounded-[28px] border border-rule bg-surface p-8 text-center">
        <h1 className="type-heading-sm text-ink">
          Profissional não encontrado
        </h1>
        <p className="mt-2 text-sm text-secondary">
          Este registro pode ter sido movido para a lixeira de 30 dias.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link
            href={`/app/${clinic.id}/professionals`}
            className="inline-flex min-h-[40px] items-center rounded-xl bg-primary px-4 text-sm font-medium text-canvas"
          >
            Voltar para profissionais
          </Link>
          <Link
            href={`/app/${clinic.id}/settings/trash`}
            className="inline-flex min-h-[40px] items-center rounded-xl border border-rule px-4 text-sm font-medium text-ink"
          >
            Ver lixeira
          </Link>
        </div>
      </div>
    );
  }

  return <ProfessionalDetailView clinic={clinic} professional={professional} />;
}
