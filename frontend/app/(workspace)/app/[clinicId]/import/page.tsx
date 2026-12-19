"use client";

import { useParams } from "next/navigation";
import { ImportWorkflowView } from "@/components/workspace/import/import-workflow-view";
import { useWorkspace } from "@/lib/workspace/store";

export default function ClinicImportPage() {
  const params = useParams<{ clinicId: string }>();
  const { getClinicById, activeClinic } = useWorkspace();
  const clinic = getClinicById(params?.clinicId ?? "") ?? activeClinic;
  return <ImportWorkflowView clinic={clinic} />;
}
