"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { ScheduleWorkspace } from "@/components/workspace/schedule/schedule-workspace";
import { useWorkspace } from "@/lib/workspace/store";

export default function ClinicSchedulePage() {
  const params = useParams<{ clinicId: string }>();
  const { getClinicById, activeClinic } = useWorkspace();
  const clinic = getClinicById(params?.clinicId ?? "") ?? activeClinic;

  return (
    <Suspense
      fallback={
        <div className="rounded-[28px] border border-rule bg-surface p-10 text-center text-sm text-secondary">
          Carregando agenda semanal...
        </div>
      }
    >
      <ScheduleWorkspace clinic={clinic} />
    </Suspense>
  );
}
