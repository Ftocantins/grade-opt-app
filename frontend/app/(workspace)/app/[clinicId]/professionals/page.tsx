"use client";

import { useParams } from "next/navigation";
import { ProfessionalsListView } from "@/components/workspace/professionals/professionals-list-view";
import { useWorkspace } from "@/lib/workspace/store";

export default function ClinicProfessionalsPage() {
  const params = useParams<{ clinicId: string }>();
  const { getClinicById, activeClinic } = useWorkspace();
  const clinic = getClinicById(params?.clinicId ?? "") ?? activeClinic;
  return <ProfessionalsListView clinic={clinic} />;
}
