"use client";

import { useParams } from "next/navigation";
import { PatientIntakeWizard } from "@/components/workspace/patients/patient-intake-wizard";
import { useWorkspace } from "@/lib/workspace/store";

export default function NewPatientPage() {
  const params = useParams<{ clinicId: string }>();
  const { getClinicById, activeClinic } = useWorkspace();
  const clinic = getClinicById(params?.clinicId ?? "") ?? activeClinic;
  return <PatientIntakeWizard clinic={clinic} />;
}
