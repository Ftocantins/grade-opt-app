"use client";

import { useParams } from "next/navigation";
import { SlicePlaceholder } from "@/components/workspace/slice-placeholder";

export default function ProfessionalsPlaceholderPage() {
  const params = useParams<{ clinicId: string }>();
  const clinicId = params?.clinicId ?? "clinica-horizonte";
  return (
    <SlicePlaceholder
      clinicId={clinicId}
      sliceLabel="Previsto na Etapa 3 do protótipo"
      title="Profissionais e disponibilidade"
      description="A gestão completa de terapeutas, habilitações por especialidade, carga contratada versus disponível e grade de horários com atalho Tempo integral entra na Etapa 3."
      plannedItems={[
        "Comparativo de carga contratada, disponível, agendada e remanescente.",
        "Editor semanal de disponibilidade clicável e arrastável sem sobrescrever exceções em silêncio.",
        "Vínculos terapêuticos ativos e acesso direto à agenda individual do profissional.",
      ]}
    />
  );
}
