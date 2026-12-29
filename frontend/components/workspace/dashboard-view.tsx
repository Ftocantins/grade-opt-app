"use client";

import { useState } from "react";
import { useWorkspaceAccess } from "@/lib/auth/workspace-access";
import { loadDraft } from "@/lib/workspace/onboarding";
import { EmptySection } from "./empty-section";

export function DashboardView() {
  const { entry, membership } = useWorkspaceAccess();
  const [created] = useState(() =>
    loadDraft(entry.user.id).draft.committedClinicId === membership?.clinic_id);
  return <EmptySection title="Dashboard" message={created
    ? "Sua clínica foi criada. Ainda não há atendimentos."
    : "Ainda não há atendimentos para exibir."} />;
}
