import type { AvailabilitySlot, Clinic, DayOfWeek, Specialty } from "./types";

/**
 * Deterministic synthetic fixtures for GradeLeve Slice 1 + Slice 2.
 * Zero real patient, professional, or clinic data.
 */

export const DEFAULT_SPECIALTIES: Specialty[] = [
  {
    id: "psicologia",
    name: "Psicologia",
    shortName: "Psico",
    tint: "honeydew",
  },
  {
    id: "fonoaudiologia",
    name: "Fonoaudiologia",
    shortName: "Fono",
    tint: "soft-blue",
  },
  {
    id: "terapia_ocupacional",
    name: "Terapia Ocupacional",
    shortName: "TO",
    tint: "lavender",
  },
  {
    id: "psicomotricidade",
    name: "Psicomotricidade",
    shortName: "Psicomot.",
    tint: "apricot",
  },
  {
    id: "aba",
    name: "ABA",
    shortName: "ABA",
    tint: "sage",
  },
];

function buildSlots(days: DayOfWeek[], hours: number[]): AvailabilitySlot[] {
  const slots: AvailabilitySlot[] = [];
  for (const day of days) {
    for (const hour of hours) {
      slots.push({ day, hour });
    }
  }
  return slots;
}

const WEEKDAYS: DayOfWeek[] = [0, 1, 2, 3, 4];
const FULL_HOURS = [8, 9, 10, 11, 13, 14, 15, 16];
const MORNING_HOURS = [8, 9, 10, 11];
const AFTERNOON_HOURS = [13, 14, 15, 16];

export const CLINICA_HORIZONTE: Clinic = {
  id: "clinica-horizonte",
  name: "Clínica Horizonte — Unidade Exemplo",
  address: "Rua Exemplo, 240 — Jardim Botânico, São Paulo - SP",
  contactEmail: "contato@clinicahorizonte.exemplo",
  institutionalEmail: "gestao@clinicahorizonte.exemplo",
  sizeBand: "ate_20",
  timezone: "America/Sao_Paulo",
  operatingDays: WEEKDAYS,
  operatingShifts: [
    { id: "manha", label: "Manhã", startHour: 8, endHour: 12 },
    { id: "tarde", label: "Tarde", startHour: 13, endHour: 17 },
  ],
  specialties: DEFAULT_SPECIALTIES,
  professionals: [
    {
      id: "prof-1",
      name: "Profissional 1",
      roleTitle: "Psicologia · Vínculo principal",
      specialtyIds: ["psicologia"],
      contractedHoursPerWeek: 24,
      availability: buildSlots(WEEKDAYS, [8, 9, 10, 11, 13, 14]),
      active: true,
    },
    {
      id: "prof-2",
      name: "Profissional 2",
      roleTitle: "Fonoaudiologia",
      specialtyIds: ["fonoaudiologia"],
      contractedHoursPerWeek: 20,
      availability: buildSlots(WEEKDAYS, [9, 10, 11, 14, 15]),
      active: true,
    },
    {
      id: "prof-3",
      name: "Profissional 3",
      roleTitle: "Terapia Ocupacional",
      specialtyIds: ["terapia_ocupacional"],
      contractedHoursPerWeek: 20,
      availability: buildSlots(WEEKDAYS, [8, 9, 10, 13, 14]),
      active: true,
    },
    {
      id: "prof-4",
      name: "Profissional 4",
      roleTitle: "Psicomotricidade",
      specialtyIds: ["psicomotricidade"],
      contractedHoursPerWeek: 12,
      availability: buildSlots([0, 2, 4], [13, 14, 15, 16]),
      active: true,
    },
    {
      id: "prof-5",
      name: "Profissional 5",
      roleTitle: "ABA · Supervisão",
      specialtyIds: ["aba"],
      contractedHoursPerWeek: 16,
      availability: buildSlots([0, 1, 3, 4], [8, 9, 15, 16]),
      active: true,
    },
    {
      id: "prof-6",
      name: "Profissional 6",
      roleTitle: "Psicologia · Apoio",
      specialtyIds: ["psicologia"],
      contractedHoursPerWeek: 12,
      availability: buildSlots([1, 2, 3], [13, 14, 15, 16]),
      active: true,
    },
  ],
  patients: [
    {
      id: "pac-a",
      name: "Paciente A",
      active: true,
      requirements: [
        { specialtyId: "psicologia", hoursPerWeek: 2 },
        { specialtyId: "terapia_ocupacional", hoursPerWeek: 1 },
      ],
      availability: buildSlots(WEEKDAYS, MORNING_HOURS),
    },
    {
      id: "pac-b",
      name: "Paciente B",
      active: true,
      requirements: [
        { specialtyId: "fonoaudiologia", hoursPerWeek: 2 },
        { specialtyId: "psicologia", hoursPerWeek: 1 },
      ],
      availability: buildSlots(WEEKDAYS, [9, 10, 11, 14, 15]),
    },
    {
      id: "pac-c",
      name: "Paciente C",
      active: true,
      requirements: [
        { specialtyId: "terapia_ocupacional", hoursPerWeek: 1 },
        { specialtyId: "fonoaudiologia", hoursPerWeek: 1 },
      ],
      availability: buildSlots(WEEKDAYS, [8, 9, 14, 15, 16]),
    },
    {
      id: "pac-d",
      name: "Paciente D",
      active: true,
      requirements: [
        { specialtyId: "psicomotricidade", hoursPerWeek: 2 },
        { specialtyId: "fonoaudiologia", hoursPerWeek: 1 },
      ],
      availability: buildSlots(WEEKDAYS, AFTERNOON_HOURS),
    },
    {
      id: "pac-e",
      name: "Paciente E",
      active: true,
      requirements: [{ specialtyId: "aba", hoursPerWeek: 2 }],
      availability: buildSlots([0, 1, 3, 4], [8, 9, 15, 16]),
    },
    {
      id: "pac-f",
      name: "Paciente F",
      active: true,
      requirements: [{ specialtyId: "psicologia", hoursPerWeek: 1 }],
      availability: buildSlots([1, 2, 3], [13, 14, 15]),
    },
    {
      id: "pac-g",
      name: "Paciente G",
      active: true,
      requirements: [
        { specialtyId: "aba", hoursPerWeek: 1 },
        { specialtyId: "psicologia", hoursPerWeek: 1 },
      ],
      availability: buildSlots(WEEKDAYS, FULL_HOURS),
    },
    {
      id: "pac-h",
      name: "Paciente H",
      active: true,
      requirements: [{ specialtyId: "psicomotricidade", hoursPerWeek: 1 }],
      availability: buildSlots([0, 2, 4], [13, 14, 15, 16]),
    },
  ],
  careLinks: [
    {
      id: "cl-1",
      patientId: "pac-a",
      specialtyId: "psicologia",
      professionalId: "prof-1",
      mandatory: true,
    },
    {
      id: "cl-2",
      patientId: "pac-a",
      specialtyId: "terapia_ocupacional",
      professionalId: "prof-3",
      mandatory: true,
    },
    {
      id: "cl-3",
      patientId: "pac-c",
      specialtyId: "terapia_ocupacional",
      professionalId: "prof-3",
      mandatory: true,
    },
    {
      id: "cl-4",
      patientId: "pac-e",
      specialtyId: "aba",
      professionalId: "prof-5",
      mandatory: true,
    },
  ],
  appointments: [
    // Seg 09h-10h: Psicologia - Paciente A / Prof 1 (vínculo)
    {
      id: "apt-1",
      clinicId: "clinica-horizonte",
      patientId: "pac-a",
      professionalId: "prof-1",
      specialtyId: "psicologia",
      day: 0,
      hour: 9,
      durationHours: 1,
      kind: "scheduled",
      status: "active",
      fixed: true,
    },
    // Seg 10h-11h: Fonoaudiologia - Paciente B / Prof 2
    {
      id: "apt-2",
      clinicId: "clinica-horizonte",
      patientId: "pac-b",
      professionalId: "prof-2",
      specialtyId: "fonoaudiologia",
      day: 0,
      hour: 10,
      durationHours: 1,
      kind: "scheduled",
      status: "active",
    },
    // Seg 14h-15h: Psicomotricidade - Paciente D / Prof 4
    {
      id: "apt-3",
      clinicId: "clinica-horizonte",
      patientId: "pac-d",
      professionalId: "prof-4",
      specialtyId: "psicomotricidade",
      day: 0,
      hour: 14,
      durationHours: 1,
      kind: "scheduled",
      status: "active",
    },
    // Seg 15h-16h: ABA - Paciente E / Prof 5 (vínculo)
    {
      id: "apt-4",
      clinicId: "clinica-horizonte",
      patientId: "pac-e",
      professionalId: "prof-5",
      specialtyId: "aba",
      day: 0,
      hour: 15,
      durationHours: 1,
      kind: "scheduled",
      status: "active",
    },
    // Ter 09h-10h: TO - Paciente C / Prof 3 (vínculo)
    {
      id: "apt-5",
      clinicId: "clinica-horizonte",
      patientId: "pac-c",
      professionalId: "prof-3",
      specialtyId: "terapia_ocupacional",
      day: 1,
      hour: 9,
      durationHours: 1,
      kind: "scheduled",
      status: "active",
    },
    // Ter 14h-15h: Psicologia - Paciente B / Prof 1
    {
      id: "apt-6",
      clinicId: "clinica-horizonte",
      patientId: "pac-b",
      professionalId: "prof-1",
      specialtyId: "psicologia",
      day: 1,
      hour: 14,
      durationHours: 1,
      kind: "scheduled",
      status: "active",
    },
    // Ter 14h-15h: CONFLITO intencional (Prof 1 duplo agendamento com Paciente G)
    {
      id: "apt-conflict-1",
      clinicId: "clinica-horizonte",
      patientId: "pac-g",
      professionalId: "prof-1",
      specialtyId: "psicologia",
      day: 1,
      hour: 14,
      durationHours: 1,
      kind: "scheduled",
      status: "conflict",
      conflictNote:
        "Sobreposição de horário para Profissional 1 (já atende Paciente B na terça-feira, 14h–15h). Mova para uma janela livre.",
    },
    // Qua 09h-10h: Fonoaudiologia - Paciente B / Prof 2
    {
      id: "apt-7",
      clinicId: "clinica-horizonte",
      patientId: "pac-b",
      professionalId: "prof-2",
      specialtyId: "fonoaudiologia",
      day: 2,
      hour: 9,
      durationHours: 1,
      kind: "scheduled",
      status: "active",
    },
    // Qua 13h-14h: Psicologia - Paciente F / Prof 6
    {
      id: "apt-8",
      clinicId: "clinica-horizonte",
      patientId: "pac-f",
      professionalId: "prof-6",
      specialtyId: "psicologia",
      day: 2,
      hour: 13,
      durationHours: 1,
      kind: "scheduled",
      status: "active",
    },
    // Qua 15h-16h: Psicomotricidade - Paciente H / Prof 4
    {
      id: "apt-9",
      clinicId: "clinica-horizonte",
      patientId: "pac-h",
      professionalId: "prof-4",
      specialtyId: "psicomotricidade",
      day: 2,
      hour: 15,
      durationHours: 1,
      kind: "scheduled",
      status: "active",
    },
    // Qui 08h-09h: ABA - Paciente E / Prof 5 (vínculo)
    {
      id: "apt-10",
      clinicId: "clinica-horizonte",
      patientId: "pac-e",
      professionalId: "prof-5",
      specialtyId: "aba",
      day: 3,
      hour: 8,
      durationHours: 1,
      kind: "scheduled",
      status: "active",
    },
    // Qui 10h-11h: PROPOSTA DE ENCAIXE (baixo impacto) - Paciente A / Psicologia / Prof 1
    {
      id: "apt-prop-1",
      clinicId: "clinica-horizonte",
      patientId: "pac-a",
      professionalId: "prof-1",
      specialtyId: "psicologia",
      day: 3,
      hour: 10,
      durationHours: 1,
      kind: "proposal",
      status: "active",
      proposalId: "prop-1",
    },
    // Qui 15h-16h: Fonoaudiologia - Paciente C / Prof 2
    {
      id: "apt-11",
      clinicId: "clinica-horizonte",
      patientId: "pac-c",
      professionalId: "prof-2",
      specialtyId: "fonoaudiologia",
      day: 3,
      hour: 15,
      durationHours: 1,
      kind: "scheduled",
      status: "active",
    },
    // Sex 09h-10h: TO - Paciente A / Prof 3 (vínculo)
    {
      id: "apt-12",
      clinicId: "clinica-horizonte",
      patientId: "pac-a",
      professionalId: "prof-3",
      specialtyId: "terapia_ocupacional",
      day: 4,
      hour: 9,
      durationHours: 1,
      kind: "scheduled",
      status: "active",
    },
    // Sex 14h-15h: PROPOSTA DE ENCAIXE (médio/alto impacto) - Paciente D / Psicomotricidade / Prof 4
    {
      id: "apt-prop-2",
      clinicId: "clinica-horizonte",
      patientId: "pac-d",
      professionalId: "prof-4",
      specialtyId: "psicomotricidade",
      day: 4,
      hour: 14,
      durationHours: 1,
      kind: "proposal",
      status: "active",
      proposalId: "prop-2",
    },
    // Sex 16h-17h: ABA - Paciente G / Prof 5
    {
      id: "apt-13",
      clinicId: "clinica-horizonte",
      patientId: "pac-g",
      professionalId: "prof-5",
      specialtyId: "aba",
      day: 4,
      hour: 16,
      durationHours: 1,
      kind: "scheduled",
      status: "active",
    },
  ],
  proposals: [
    {
      id: "prop-1",
      title: "Encaixe integral · Paciente A (Psicologia)",
      patientId: "pac-a",
      specialtyId: "psicologia",
      summary: "Inserção da 2ª sessão semanal em Qui 10h–11h com Profissional 1.",
      rationale:
        "Janela compatível com o turno da manhã do paciente e disponibilidade do Profissional 1, sem deslocar atendimentos existentes.",
      impact: "baixo",
      impactReason:
        "Inserção em horário livre preservando todos os vínculos obrigatórios e sem alterar sessões vigentes.",
      status: "pending",
      createdAt: "2026-12-19T09:15:00.000Z",
      targetAppointmentIds: ["apt-prop-1"],
    },
    {
      id: "prop-2",
      title: "Expansão de sessão · Paciente D (Psicomotricidade)",
      patientId: "pac-d",
      specialtyId: "psicomotricidade",
      summary: "Alocação complementar em Sex 14h–15h com Profissional 4.",
      rationale:
        "Completa a demanda semanal de Psicomotricidade usando o turno da tarde disponível. Exige revisão prévia da coordenação.",
      impact: "alto",
      impactReason:
        "Impacta a reserva de capacidade da sexta-feira à tarde para novas triagens (regra ilustrativa de alto impacto).",
      status: "pending",
      createdAt: "2026-12-19T09:42:00.000Z",
      targetAppointmentIds: ["apt-prop-2"],
    },
  ],
  pendingIssues: [
    {
      id: "issue-conflict-1",
      type: "conflict",
      priority: "alta",
      origin: "Agenda",
      title: "Sobreposição para Profissional 1 (Ter 14h–15h)",
      description:
        "Paciente B e Paciente G estão alocados no mesmo horário com Profissional 1. Mova Paciente G para uma janela livre de Psicologia (ex.: Qua 14h–15h com Profissional 6).",
      targetPath: "/app/clinica-horizonte/schedule?view=profissional&focus=apt-conflict-1",
      targetSlotId: "apt-conflict-1",
      resolved: false,
    },
    {
      id: "issue-prop-1",
      type: "proposal",
      priority: "media",
      origin: "Motor",
      title: "Proposta de encaixe · Paciente A (Qui 10h–11h)",
      description:
        "Inserção integral de baixo impacto preservando o vínculo obrigatório com Profissional 1.",
      targetPath: "/app/clinica-horizonte/schedule?view=clinica&focus=apt-prop-1",
      targetSlotId: "apt-prop-1",
      proposalId: "prop-1",
      resolved: false,
    },
    {
      id: "issue-prop-2",
      type: "proposal",
      priority: "media",
      origin: "Motor",
      title: "Alocação de alto impacto · Paciente D (Sex 14h–15h)",
      description:
        "Requer aprovação do Gestor (ou delegação específica ativa) antes da publicação na grade.",
      targetPath: "/app/clinica-horizonte/schedule?view=clinica&focus=apt-prop-2",
      targetSlotId: "apt-prop-2",
      proposalId: "prop-2",
      resolved: false,
    },
    {
      id: "issue-import-1",
      type: "import_flag",
      priority: "baixa",
      origin: "Importação",
      title: "Disponibilidade de quinta-feira pendente (lote demo)",
      description:
        "Flag de revisão simulada: confirmar se Paciente H pode ser atendido em janela alternativa da tarde.",
      targetPath: "/app/clinica-horizonte/import",
      resolved: false,
    },
  ],
  scheduleVersion: {
    version: "v1.4",
    major: 1,
    minor: 4,
    updatedAt: "2026-12-19T08:30:00.000Z",
    updatedBy: "Gestor (exemplo)",
    summary: "Grade semanal base com 2 propostas em revisão e 1 conflito sinalizado.",
  },
  auditLog: [
    {
      id: "aud-1",
      timestamp: "2026-12-19T09:42:00.000Z",
      actor: "Motor CP-SAT (simulação)",
      origin: "Motor",
      action: "Proposta gerada",
      detail: "Encaixe de Paciente D em Sex 14h–15h aguardando aprovação.",
      version: "v1.4",
    },
    {
      id: "aud-2",
      timestamp: "2026-12-19T09:15:00.000Z",
      actor: "Motor CP-SAT (simulação)",
      origin: "Motor",
      action: "Proposta gerada",
      detail: "Encaixe integral de baixo impacto para Paciente A em Qui 10h–11h.",
      version: "v1.4",
    },
    {
      id: "aud-3",
      timestamp: "2026-12-19T08:30:00.000Z",
      actor: "Gestor (exemplo)",
      origin: "Manual",
      action: "Grade base carregada",
      detail: "Versão inicial sintética v1.4 para validação de UX.",
      version: "v1.4",
    },
  ],
};

export const CLINICA_NOVA: Clinic = {
  id: "clinica-nova",
  name: "Clínica Nova — Recém-configurada",
  address: "Avenida das Flores, 100 — Campinas - SP",
  contactEmail: "oi@clinicanova.exemplo",
  institutionalEmail: "diretoria@clinicanova.exemplo",
  sizeBand: "ate_10",
  timezone: "America/Sao_Paulo",
  operatingDays: WEEKDAYS,
  operatingShifts: [
    { id: "manha", label: "Manhã", startHour: 8, endHour: 12 },
    { id: "tarde", label: "Tarde", startHour: 14, endHour: 18 },
  ],
  specialties: DEFAULT_SPECIALTIES.slice(0, 3),
  professionals: [],
  patients: [],
  careLinks: [],
  appointments: [],
  proposals: [],
  pendingIssues: [],
  scheduleVersion: {
    version: "v1.0",
    major: 1,
    minor: 0,
    updatedAt: "2026-12-19T10:00:00.000Z",
    updatedBy: "Gestor (exemplo)",
    summary: "Configuração inicial concluída — sem atendimentos cadastrados.",
  },
  auditLog: [
    {
      id: "aud-nova-1",
      timestamp: "2026-12-19T10:00:00.000Z",
      actor: "Gestor (exemplo)",
      origin: "Manual",
      action: "Clínica criada",
      detail: "Onboarding mínimo concluído (dados institucionais e funcionamento).",
      version: "v1.0",
    },
  ],
};

export const INITIAL_CLINICS: Clinic[] = [CLINICA_HORIZONTE, CLINICA_NOVA];
