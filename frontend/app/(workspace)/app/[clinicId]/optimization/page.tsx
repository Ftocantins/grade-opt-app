"use client";

import { useParams } from "next/navigation";
import { SlicePlaceholder } from "@/components/workspace/slice-placeholder";

export default function OptimizationPlaceholderPage() {
  const params = useParams<{ clinicId: string }>();
  const clinicId = params?.clinicId ?? "clinica-horizonte";
  return (
    <SlicePlaceholder
      clinicId={clinicId}
      sliceLabel="Previsto na Etapa 3 do protótipo"
      title="Otimização e propostas"
      description="Enquanto isso, você já pode revisar e aprovar as 2 propostas sintéticas diretamente na Agenda semanal. Na Etapa 3, esta página reunirá o histórico de execuções e o modal completo de alternativas diante de capacidade insuficiente."
      plannedItems={[
        "Separação explícita entre estado do job, status matemático (OPTIMAL/FEASIBLE/INFEASIBLE) e estado da agenda.",
        "Diagnóstico de déficit por especialidade e alternativas condicionadas (ampliar carga, início posterior, oferta parcial).",
        "Aprovação, comparação de versões e registro auditável de decisões.",
      ]}
    />
  );
}
