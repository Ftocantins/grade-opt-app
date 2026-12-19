"use client";

import { useParams } from "next/navigation";
import { ClinicSettingsView } from "@/components/workspace/settings/clinic-settings-view";
import { useWorkspace } from "@/lib/workspace/store";

export default function ClinicSettingsPage() {
  const params = useParams<{ clinicId: string }>();
  const { getClinicById, activeClinic } = useWorkspace();
  const clinic = getClinicById(params?.clinicId ?? "") ?? activeClinic;
  return <ClinicSettingsView clinic={clinic} />;
}
