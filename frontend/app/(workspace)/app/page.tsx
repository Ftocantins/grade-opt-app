"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/lib/workspace/store";

export default function AppEntryPage() {
  const router = useRouter();
  const { activeClinicId, activeRole, hydrated } = useWorkspace();

  useEffect(() => {
    if (!hydrated) return;
    if (!activeClinicId) {
      router.replace("/app/clinics");
      return;
    }
    const targetSection = activeRole === "gerente" ? "schedule" : "dashboard";
    router.replace(`/app/${activeClinicId}/${targetSection}`);
  }, [hydrated, activeClinicId, activeRole, router]);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas px-4 text-sm text-secondary">
      Abrindo ambiente da clínica...
    </div>
  );
}
