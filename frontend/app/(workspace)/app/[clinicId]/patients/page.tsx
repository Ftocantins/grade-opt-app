"use client";

import { useParams } from "next/navigation";
import { SlicePlaceholder } from "@/components/workspace/slice-placeholder";

export default function PatientsPlaceholderPage() {
  const params = useParams<{ clinicId: string }>();
  const clinicId = params?.clinicId ?? "clinica-horizonte";
  return (
    <SlicePlaceholder
      clinicId={clinicId}
      sliceLabel="Previsto na Etapa 3 do protótipo"
      title="Pacientes e admissão"
      description="Nesta etapa serão entregues a ficha central do paciente, o editor arrastável de disponibilidade semanal e o fluxo completo de + Novo paciente com entrada por IA (texto) ou formulário manual."
      plannedItems={[
        "Lista pesquisável com filtros por status, especialidade e demanda não atendida.",
        "Ficha central: identificação enxuta, terapias, vínculos obrigatórios e agenda própria.",
        "Admissão com escolha separada entre modo de entrada (IA texto vs. formulário) e modo de alocação (otimizada vs. manual).",
      ]}
    />
  );
}
