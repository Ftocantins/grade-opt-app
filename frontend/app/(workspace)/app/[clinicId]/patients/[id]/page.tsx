"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { PatientDetailView } from "@/components/workspace/patients/patient-detail-view";
import { useWorkspace } from "@/lib/workspace/store";

export default function PatientDetailPage() {
  const params = useParams<{ clinicId: string; id: string }>();
  const { getClinicById, activeClinic } = useWorkspace();
  const clinic = getClinicById(params?.clinicId ?? "") ?? activeClinic;
  const patient = clinic.patients.find((p) => p.id === params?.id);

  if (!patient) {
    return (
      <div className="rounded-[28px] border border-rule bg-surface p-8 text-center">
        <h1 className="type-heading-sm text-ink">Paciente não encontrado</h1>
        <p className="mt-2 text-sm text-secondary">
          Este registro pode ter sido movido para a lixeira de 30 dias.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link
            href={`/app/${clinic.id}/patients`}
            className="inline-flex min-h-[40px] items-center rounded-xl bg-primary px-4 text-sm font-medium text-canvas"
          >
            Voltar para pacientes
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

  return <PatientDetailView clinic={clinic} patient={patient} />;
}
