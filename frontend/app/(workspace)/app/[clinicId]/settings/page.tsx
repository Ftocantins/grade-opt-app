"use client";

import { useParams } from "next/navigation";
import { SlicePlaceholder } from "@/components/workspace/slice-placeholder";

export default function SettingsPlaceholderPage() {
  const params = useParams<{ clinicId: string }>();
  const clinicId = params?.clinicId ?? "clinica-horizonte";
  return (
    <SlicePlaceholder
      clinicId={clinicId}
      sliceLabel="Previsto na Etapa 4 do protótipo"
      title="Configurações, acessos e histórico"
      description="Na Etapa 4 serão construídas a matriz de permissões (Gestor + até 3 Gerentes), a delegação específica de alto impacto, a trilha de auditoria e a lixeira com janela de recuperação de 30 dias."
      plannedItems={[
        "Edição de dados institucionais, funcionamento e catálogo de especialidades da clínica.",
        "Convites por e-mail e permissões configuráveis por gerente.",
        "Histórico auditável e restauração revalidada de itens excluídos (30 dias).",
      ]}
    />
  );
}
