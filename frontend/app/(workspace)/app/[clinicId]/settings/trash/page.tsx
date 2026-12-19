"use client";

import { useParams } from "next/navigation";
import { TrashRecoveryView } from "@/components/workspace/settings/trash-recovery-view";
import { useWorkspace } from "@/lib/workspace/store";

export default function ClinicTrashSettingsPage() {
  const params = useParams<{ clinicId: string }>();
  const { getClinicById, activeClinic } = useWorkspace();
  const clinic = getClinicById(params?.clinicId ?? "") ?? activeClinic;
  return <TrashRecoveryView clinic={clinic} />;
}
