"use client";

import { useParams } from "next/navigation";
import { DashboardView } from "@/components/workspace/dashboard-view";
import { useWorkspace } from "@/lib/workspace/store";

export default function ClinicDashboardPage() {
  const params = useParams<{ clinicId: string }>();
  const { getClinicById, activeClinic } = useWorkspace();
  const clinic = getClinicById(params?.clinicId ?? "") ?? activeClinic;
  return <DashboardView clinic={clinic} />;
}
