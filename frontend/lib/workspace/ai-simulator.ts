import type { Clinic } from "./types";
import { DAY_LABELS, formatHourSlot } from "./types";
import { computeClinicMetrics, computeSpecialtyBreakdown } from "./metrics";

/**
 * Pure read-only intent router simulating the backend-authorized contextual
 * AI assistant described in Jornada §12 (D17).
 * - Never executes writes or SQL.
 * - Strictly scoped to the active clinic passed as argument.
 */

export type AllowedAiIntent =
  | "list_vacant_slots"
  | "list_pending_issues"
  | "list_patient_schedule"
  | "list_professional_load"
  | "list_proposals"
  | "unknown";

export interface AiAssistantReply {
  intent: AllowedAiIntent;
  title: string;
  answer: string;
  bullets: string[];
  link?: {
    label: string;
    href: string;
  };
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export function queryWorkspaceAssistant(
  clinic: Clinic,
  rawQuery: string
): AiAssistantReply {
  const q = normalize(rawQuery);
  const metrics = computeClinicMetrics(clinic);

  if (!q) {
    return {
      intent: "unknown",
      title: "Como posso ajudar?",
      answer:
        "Faça uma pergunta de consulta sobre horários livres, pendências, propostas ou agenda de pacientes e profissionais desta clínica.",
      bullets: [],
    };
  }

  // 1. Proposals
  if (q.includes("proposta") || q.includes("aprov") || q.includes("encaixe")) {
    const activeProps = clinic.proposals.filter(
      (p) => p.status === "pending" || p.status === "awaiting_manager"
    );
    return {
      intent: "list_proposals",
      title: `Propostas em revisão · ${clinic.name}`,
      answer:
        activeProps.length > 0
          ? `Encontrei ${activeProps.length} proposta(s) aguardando decisão na grade ${clinic.scheduleVersion.version}.`
          : "Não há propostas de otimização pendentes nesta clínica.",
      bullets: activeProps.map(
        (p) => `${p.title} (impacto ${p.impact}) — ${p.summary}`
      ),
      link: {
        label: "Revisar na agenda",
        href: `/app/${clinic.id}/schedule`,
      },
    };
  }

  // 2. Pending issues / conflicts
  if (
    q.includes("pendencia") ||
    q.includes("conflito") ||
    q.includes("problema") ||
    q.includes("atencao")
  ) {
    const open = clinic.pendingIssues.filter((i) => !i.resolved);
    return {
      intent: "list_pending_issues",
      title: "Pendências autorizadas da clínica",
      answer:
        open.length > 0
          ? `Há ${open.length} item(ns) aberto(s) que pedem atenção da coordenação.`
          : "Nenhuma pendência aberta encontrada nesta clínica.",
      bullets: open.map(
        (i) => `[${i.origin} · prioridade ${i.priority}] ${i.title}`
      ),
      link: {
        label: "Ver no dashboard",
        href: `/app/${clinic.id}/dashboard`,
      },
    };
  }

  // 3. Specific patient schedule lookup
  const matchedPatient = clinic.patients.find((p) =>
    q.includes(normalize(p.name))
  );
  if (matchedPatient || q.includes("paciente")) {
    const patient = matchedPatient ?? clinic.patients[0];
    if (!patient) {
      return {
        intent: "list_patient_schedule",
        title: "Nenhum paciente cadastrado",
        answer:
          "Esta clínica ainda não possui pacientes cadastrados. Use o onboarding operacional no dashboard para começar.",
        bullets: [],
        link: {
          label: "Abrir dashboard",
          href: `/app/${clinic.id}/dashboard`,
        },
      };
    }

    const sessions = clinic.appointments.filter(
      (a) => a.patientId === patient.id
    );
    const bullets = sessions.map((s) => {
      const spec = clinic.specialties.find((sp) => sp.id === s.specialtyId);
      const prof = clinic.professionals.find((pr) => pr.id === s.professionalId);
      const tag = s.kind === "proposal" ? " [Proposta]" : "";
      return `${DAY_LABELS[s.day]} ${formatHourSlot(s.hour)} — ${spec?.name ?? "Terapia"} com ${prof?.name ?? "Profissional"}${tag}`;
    });

    return {
      intent: "list_patient_schedule",
      title: `Agenda autorizada · ${patient.name}`,
      answer:
        sessions.length > 0
          ? `${patient.name} possui ${sessions.length} horário(s) registrado(s) (incluindo propostas em revisão, se houver).`
          : `${patient.name} ainda não possui sessões na grade atual.`,
      bullets,
      link: {
        label: "Abrir visão por paciente",
        href: `/app/${clinic.id}/schedule?view=paciente&entity=${patient.id}`,
      },
    };
  }

  // 4. Vacant slots / free hours / specialty capacity
  if (
    q.includes("livre") ||
    q.includes("vaga") ||
    q.includes("disponiv") ||
    q.includes("psico") ||
    q.includes("fono") ||
    q.includes("ocupacao") ||
    q.includes("aba")
  ) {
    const breakdown = computeSpecialtyBreakdown(clinic);
    const specFilter = breakdown.find((row) =>
      q.includes(normalize(row.specialtyName.slice(0, 4)))
    );
    const rows = specFilter ? [specFilter] : breakdown;

    return {
      intent: "list_vacant_slots",
      title: specFilter
        ? `Capacidade · ${specFilter.specialtyName}`
        : "Resumo de horas vagas planejadas",
      answer:
        metrics.availableHoursPerWeek > 0
          ? `A clínica tem ${metrics.vacantHoursPerWeek} h/semana vagas planejadas (${metrics.plannedOccupancyLabel} de ocupação planejada sobre ${metrics.availableHoursPerWeek} h disponíveis).`
          : "Sem base calculável de horas disponíveis nesta clínica ainda.",
      bullets: rows.map(
        (r) =>
          `${r.specialtyName}: ${r.vacantHours} h vagas (${r.scheduledHours} h agendadas de ${r.availableHours} h disponíveis)`
      ),
      link: {
        label: "Explorar janelas na agenda",
        href: specFilter
          ? `/app/${clinic.id}/schedule?view=especialidade&entity=${specFilter.specialtyId}`
          : `/app/${clinic.id}/schedule`,
      },
    };
  }

  // 5. Professional load
  if (q.includes("profissional") || q.includes("terapeuta") || q.includes("carga")) {
    const bullets = clinic.professionals.map((prof) => {
      const assigned = clinic.appointments.filter(
        (a) => a.professionalId === prof.id && a.kind === "scheduled"
      ).length;
      return `${prof.name} (${prof.roleTitle}): ${assigned} h agendadas / ${prof.contractedHoursPerWeek} h contratadas`;
    });

    return {
      intent: "list_professional_load",
      title: `Carga da equipe · ${clinic.name}`,
      answer:
        bullets.length > 0
          ? `Encontrei ${bullets.length} profissional(is) ativo(s) nesta clínica.`
          : "Nenhum profissional cadastrado nesta clínica ainda.",
      bullets,
      link: {
        label: "Ver por profissional",
        href: `/app/${clinic.id}/schedule?view=profissional`,
      },
    };
  }

  return {
    intent: "unknown",
    title: "Consulta fora das intenções permitidas",
    answer:
      "Nesta prévia de leitura autorizada, consigo consultar: horários livres, pendências, propostas, agenda de um paciente ou carga dos profissionais. Não executo alterações nem consultas SQL diretas.",
    bullets: [
      "Ex.: “Quais horários livres de Psicologia?”",
      "Ex.: “Quais pendências aguardam decisão?”",
      "Ex.: “Agenda do Paciente A”",
    ],
  };
}
