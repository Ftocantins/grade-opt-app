"use client";

import { useParams } from "next/navigation";
import { ProfessionalCreateForm } from "@/components/workspace/professionals/professional-create-form";
import { useWorkspace } from "@/lib/workspace/store";

export default function NewProfessionalPage() {
  const params = useParams<{ clinicId: string }>();
  const { getClinicById, activeClinic } = useWorkspace();
  const clinic = getClinicById(params?.clinicId ?? "") ?? activeClinic;
  return <ProfessionalCreateForm clinic={clinic} />;
}
