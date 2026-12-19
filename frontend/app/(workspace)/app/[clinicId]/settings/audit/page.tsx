"use client";

import { useParams } from "next/navigation";
import { AuditLogView } from "@/components/workspace/settings/audit-log-view";
import { useWorkspace } from "@/lib/workspace/store";

export default function ClinicAuditSettingsPage() {
  const params = useParams<{ clinicId: string }>();
  const { getClinicById, activeClinic } = useWorkspace();
  const clinic = getClinicById(params?.clinicId ?? "") ?? activeClinic;
  return <AuditLogView clinic={clinic} />;
}
