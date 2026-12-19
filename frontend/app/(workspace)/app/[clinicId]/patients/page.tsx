"use client";

import { useParams } from "next/navigation";
import { PatientsListView } from "@/components/workspace/patients/patients-list-view";
import { useWorkspace } from "@/lib/workspace/store";

export default function ClinicPatientsPage() {
  const params = useParams<{ clinicId: string }>();
  const { getClinicById, activeClinic } = useWorkspace();
  const clinic = getClinicById(params?.clinicId ?? "") ?? activeClinic;
  return <PatientsListView clinic={clinic} />;
}
