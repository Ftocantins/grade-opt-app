"use client";

import { useParams } from "next/navigation";
import { SlicePlaceholder } from "@/components/workspace/slice-placeholder";

export default function ImportPlaceholderPage() {
  const params = useParams<{ clinicId: string }>();
  const clinicId = params?.clinicId ?? "clinica-horizonte";
  return (
    <SlicePlaceholder
      clinicId={clinicId}
      sliceLabel="Previsto na Etapa 4 do protótipo"
      title="Importação assistida de arquivos"
      description="A importação multimodal (CSV, XLSX, PDF e DOCX) com extração em staging, flags rastreáveis de ambiguidade e resolução guiada será adicionada na Etapa 4."
      plannedItems={[
        "Envio de até 5–6 arquivos heterogêneos por lote (limite final a confirmar).",
        "Resolução de pendências bloqueantes por perguntas guiadas ou edição manual antes de consolidar a grade.",
        "Escalonamento opcional Preciso de assistência humana sem envio automático de anexos sensíveis.",
      ]}
    />
  );
}
