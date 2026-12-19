"use client";

import { useParams } from "next/navigation";
import { OptimizationHubView } from "@/components/workspace/optimization/optimization-hub-view";
import { useWorkspace } from "@/lib/workspace/store";

export default function ClinicOptimizationPage() {
  const params = useParams<{ clinicId: string }>();
  const { getClinicById, activeClinic } = useWorkspace();
  const clinic = getClinicById(params?.clinicId ?? "") ?? activeClinic;
  return <OptimizationHubView clinic={clinic} />;
}
