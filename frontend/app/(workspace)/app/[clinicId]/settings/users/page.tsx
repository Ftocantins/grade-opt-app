"use client";

import { useParams } from "next/navigation";
import { UsersPermissionsView } from "@/components/workspace/settings/users-permissions-view";
import { useWorkspace } from "@/lib/workspace/store";

export default function ClinicUsersSettingsPage() {
  const params = useParams<{ clinicId: string }>();
  const { getClinicById, activeClinic } = useWorkspace();
  const clinic = getClinicById(params?.clinicId ?? "") ?? activeClinic;
  return <UsersPermissionsView clinic={clinic} />;
}
