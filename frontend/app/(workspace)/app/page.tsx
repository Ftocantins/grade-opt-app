"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useWorkspaceAccess } from "@/lib/auth/workspace-access";
import { entryDestination } from "@/lib/workspace/routing";

export default function AppEntryPage() {
  const { entry } = useWorkspaceAccess();
  const router = useRouter();
  useEffect(() => {
    router.replace(entryDestination(entry));
  }, [entry, router]);

  return <main id="conteudo-principal" tabIndex={-1} aria-busy="true" className="p-8">Verificando acesso…</main>;
}
