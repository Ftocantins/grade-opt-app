/**
 * Centralized Brazilian Portuguese copy and synthetic product fixtures for
 * GradeLeve pre-login pages.
 *
 * Guardrails:
 * - No real patient, professional, or clinic data.
 * - Synthetic demos are always labeled as illustrative.
 * - Planned features are never presented as launched guarantees.
 */

export type SpecialtyId = "psicologia" | "fonoaudiologia" | "terapia_ocupacional";

export type SlotKind = "scheduled" | "available" | "proposal";

export interface ScheduleSlot {
  id: string;
  dayIndex: number; // 0 = Seg ... 4 = Sex
  timeIndex: number; // 0 = 09h–10h, 1 = 10h–11h, 2 = 14h–15h, 3 = 15h–16h
  specialty?: SpecialtyId;
  specialtyLabel: string;
  subjectLabel: string;
  secondaryLabel: string;
  kind: SlotKind;
  careLink?: boolean;
}

export type ScheduleViewKey = "clinica" | "profissional" | "paciente";

export interface ScheduleViewFixture {
  key: ScheduleViewKey;
  label: string;
  heading: string;
  contextLine: string;
  summaryText: string;
  selectedDetail: {
    title: string;
    specialty: string;
    time: string;
    availability: string;
    careLink: string;
    status: string;
  };
  slots: ScheduleSlot[];
}

export const WEEK_DAYS = ["Seg", "Ter", "Qua", "Qui", "Sex"] as const;
export const TIME_WINDOWS = [
  "09h–10h",
  "10h–11h",
  "14h–15h",
  "15h–16h",
] as const;

export const SCHEDULE_VIEWS: Record<ScheduleViewKey, ScheduleViewFixture> = {
  clinica: {
    key: "clinica",
    label: "Clínica",
    heading: "Agenda da clínica · Clínica Exemplo",
    contextLine: "Semana demonstrativa · Equipe A (visão consolidada)",
    summaryText:
      "Visão semanal consolidada com sessões de Psicologia, Fonoaudiologia e Terapia Ocupacional, horários disponíveis e proposta de encaixe aguardando revisão.",
    selectedDetail: {
      title: "Proposta de encaixe · Paciente A",
      specialty: "Psicologia",
      time: "Quinta-feira, 10h–11h",
      availability: "Compatível com janela do paciente e da Equipe A",
      careLink: "Vínculo terapêutico preservado (Profissional 1)",
      status: "Em revisão · não publicado",
    },
    slots: [
      {
        id: "c-1",
        dayIndex: 0,
        timeIndex: 0,
        specialty: "psicologia",
        specialtyLabel: "Psicologia",
        subjectLabel: "Paciente A",
        secondaryLabel: "Profissional 1",
        kind: "scheduled",
        careLink: true,
      },
      {
        id: "c-2",
        dayIndex: 0,
        timeIndex: 1,
        specialty: "fonoaudiologia",
        specialtyLabel: "Fonoaudiologia",
        subjectLabel: "Paciente B",
        secondaryLabel: "Profissional 2",
        kind: "scheduled",
      },
      {
        id: "c-3",
        dayIndex: 1,
        timeIndex: 0,
        specialty: "terapia_ocupacional",
        specialtyLabel: "Terapia Ocupacional",
        subjectLabel: "Paciente C",
        secondaryLabel: "Profissional 3",
        kind: "scheduled",
        careLink: true,
      },
      {
        id: "c-4",
        dayIndex: 1,
        timeIndex: 2,
        specialty: "psicologia",
        specialtyLabel: "Psicologia",
        subjectLabel: "Paciente B",
        secondaryLabel: "Profissional 1",
        kind: "scheduled",
      },
      {
        id: "c-5",
        dayIndex: 2,
        timeIndex: 2,
        specialtyLabel: "Horário disponível",
        subjectLabel: "Janela livre",
        secondaryLabel: "Equipe A · 1h",
        kind: "available",
      },
      {
        id: "c-6",
        dayIndex: 3,
        timeIndex: 1,
        specialty: "psicologia",
        specialtyLabel: "Proposta de encaixe",
        subjectLabel: "Paciente A",
        secondaryLabel: "Psicologia · Profissional 1",
        kind: "proposal",
        careLink: true,
      },
      {
        id: "c-7",
        dayIndex: 3,
        timeIndex: 3,
        specialty: "fonoaudiologia",
        specialtyLabel: "Fonoaudiologia",
        subjectLabel: "Paciente C",
        secondaryLabel: "Profissional 2",
        kind: "scheduled",
      },
      {
        id: "c-8",
        dayIndex: 4,
        timeIndex: 0,
        specialty: "terapia_ocupacional",
        specialtyLabel: "Terapia Ocupacional",
        subjectLabel: "Paciente A",
        secondaryLabel: "Profissional 3",
        kind: "scheduled",
        careLink: true,
      },
      {
        id: "c-9",
        dayIndex: 4,
        timeIndex: 2,
        specialtyLabel: "Horário disponível",
        subjectLabel: "Janela livre",
        secondaryLabel: "Equipe A · 1h",
        kind: "available",
      },
    ],
  },
  profissional: {
    key: "profissional",
    label: "Profissional",
    heading: "Agenda por profissional · Profissional 1",
    contextLine: "Especialidade: Psicologia · Carga ilustrativa na semana",
    summaryText:
      "Visão individual do terapeuta mostrando sessões vigentes, janelas livres dentro da disponibilidade declarada e um encaixe sugerido em análise.",
    selectedDetail: {
      title: "Janela em análise · Profissional 1",
      specialty: "Psicologia",
      time: "Quinta-feira, 10h–11h",
      availability: "Dentro da jornada declarada (Seg–Sex)",
      careLink: "Continuidade mantida com Paciente A",
      status: "Aguardando confirmação da equipe",
    },
    slots: [
      {
        id: "p-1",
        dayIndex: 0,
        timeIndex: 0,
        specialty: "psicologia",
        specialtyLabel: "Psicologia",
        subjectLabel: "Paciente A",
        secondaryLabel: "Vínculo ativo",
        kind: "scheduled",
        careLink: true,
      },
      {
        id: "p-2",
        dayIndex: 1,
        timeIndex: 2,
        specialty: "psicologia",
        specialtyLabel: "Psicologia",
        subjectLabel: "Paciente B",
        secondaryLabel: "Sessão regular",
        kind: "scheduled",
      },
      {
        id: "p-3",
        dayIndex: 2,
        timeIndex: 0,
        specialtyLabel: "Horário disponível",
        subjectLabel: "Disponível",
        secondaryLabel: "Psicologia · 1h",
        kind: "available",
      },
      {
        id: "p-4",
        dayIndex: 3,
        timeIndex: 1,
        specialty: "psicologia",
        specialtyLabel: "Proposta de encaixe",
        subjectLabel: "Paciente A",
        secondaryLabel: "2ª sessão semanal",
        kind: "proposal",
        careLink: true,
      },
      {
        id: "p-5",
        dayIndex: 4,
        timeIndex: 1,
        specialtyLabel: "Horário disponível",
        subjectLabel: "Disponível",
        secondaryLabel: "Psicologia · 1h",
        kind: "available",
      },
    ],
  },
  paciente: {
    key: "paciente",
    label: "Paciente",
    heading: "Agenda por paciente · Paciente A",
    contextLine: "Plano semanal ilustrativo: Psicologia (2h) e Terapia Ocupacional (1h)",
    summaryText:
      "Visão centrada no paciente, destacando todas as especialidades da semana, profissionais vinculados e a proposta para completar a demanda sem sobreposição.",
    selectedDetail: {
      title: "Sessão proposta · Paciente A",
      specialty: "Psicologia (2ª sessão)",
      time: "Quinta-feira, 10h–11h",
      availability: "Turno da manhã disponível para o paciente",
      careLink: "Mesmo terapeuta da segunda-feira (Profissional 1)",
      status: "Proposta pronta para revisão",
    },
    slots: [
      {
        id: "pa-1",
        dayIndex: 0,
        timeIndex: 0,
        specialty: "psicologia",
        specialtyLabel: "Psicologia",
        subjectLabel: "Profissional 1",
        secondaryLabel: "Vínculo obrigatório",
        kind: "scheduled",
        careLink: true,
      },
      {
        id: "pa-2",
        dayIndex: 3,
        timeIndex: 1,
        specialty: "psicologia",
        specialtyLabel: "Proposta de encaixe",
        subjectLabel: "Profissional 1",
        secondaryLabel: "Completa demanda semanal",
        kind: "proposal",
        careLink: true,
      },
      {
        id: "pa-3",
        dayIndex: 4,
        timeIndex: 0,
        specialty: "terapia_ocupacional",
        specialtyLabel: "Terapia Ocupacional",
        subjectLabel: "Profissional 3",
        secondaryLabel: "Vínculo obrigatório",
        kind: "scheduled",
        careLink: true,
      },
    ],
  },
};

export interface ProcessStepItem {
  number: string;
  title: string;
  description: string;
  tag: string;
}

export const PROCESS_STEPS: ProcessStepItem[] = [
  {
    number: "01",
    title: "Configure a clínica.",
    description:
      "Informe os dados institucionais e os dias e horários de funcionamento. Sem cadastros clínicos obrigatórios na entrada.",
    tag: "Entrada simplificada",
  },
  {
    number: "02",
    title: "Organize os dados.",
    description:
      "Cadastre profissionais, pacientes, terapias e disponibilidades; a importação assistida de arquivos existentes é uma opção prevista.",
    tag: "Cadastros e importação",
  },
  {
    number: "03",
    title: "Avalie os encaixes.",
    description:
      "O motor de otimização matemática considera a demanda, a agenda vigente e as restrições de atendimento. A alocação manual segue disponível.",
    tag: "Motor CP-SAT ou manual",
  },
  {
    number: "04",
    title: "Revise e decida.",
    description:
      "Analise a proposta, as pendências e as alternativas; alterações seguem validação no backend e as autorizações definidas pela clínica.",
    tag: "Controle da equipe",
  },
];

export interface FaqItem {
  id: string;
  category:
    | "Produto"
    | "Implantação"
    | "Agenda e admissão"
    | "Dados e IA"
    | "Contratação";
  question: string;
  answer: string;
  featuredOnLanding?: boolean;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: "clinicas",
    category: "Produto",
    question: "Para quais clínicas o GradeLeve foi pensado?",
    answer:
      "Para clínicas brasileiras de terapias multidisciplinares, com foco inicial em quem atende pessoas com transtorno do espectro autista (TEA) e precisa coordenar múltiplas especialidades, disponibilidades e vínculos terapêuticos.",
    featuredOnLanding: true,
  },
  {
    id: "decisao-gestor",
    category: "Produto",
    question: "O sistema substitui a decisão do gestor?",
    answer:
      "Não. A proposta é auxiliar o planejamento com clareza sobre restrições e alternativas. Mudanças relevantes dependem de validação técnica e das regras de autorização estabelecidas pela clínica.",
    featuredOnLanding: true,
  },
  {
    id: "horarios-terapeuticos",
    category: "Agenda e admissão",
    question: "Como o GradeLeve considera os horários terapêuticos?",
    answer:
      "O planejamento utiliza otimização matemática (OR-Tools CP-SAT) para considerar a disponibilidade das pessoas, o funcionamento da clínica, a carga por especialidade e os vínculos obrigatórios, conforme os dados fornecidos.",
    featuredOnLanding: true,
  },
  {
    id: "alocacao-manual",
    category: "Agenda e admissão",
    question: "Posso continuar organizando a agenda manualmente?",
    answer:
      "Sim. O produto prevê alocação manual com validação de conflitos pelo backend, sem acionar o motor de otimização nem reorganizar outras sessões automaticamente.",
    featuredOnLanding: true,
  },
  {
    id: "planilhas",
    category: "Implantação",
    question: "Preciso abandonar minhas planilhas?",
    answer:
      "A importação assistida de arquivos existentes (CSV, XLSX, PDF e DOCX) é uma funcionalidade planejada. As informações extraídas passam por revisão de pendências antes de consolidar a grade.",
    featuredOnLanding: true,
  },
  {
    id: "uso-ia",
    category: "Dados e IA",
    question: "Como a inteligência artificial é utilizada?",
    answer:
      "A proposta envolve interpretar texto livre no cadastro e consultar informações autorizadas na área autenticada. O backend controla acesso, validação e operações; a IA não tem acesso direto ao banco de dados nem substitui o motor matemático.",
    featuredOnLanding: true,
  },
  {
    id: "calculadora-garantia",
    category: "Contratação",
    question: "A calculadora garante economia para minha clínica?",
    answer:
      "Não. Ela mostra um cenário hipotético baseado exclusivamente nas premissas informadas por você. Resultados reais dependem da rotina e dos dados efetivos de cada operação.",
    featuredOnLanding: true,
  },
  {
    id: "precos",
    category: "Contratação",
    question: "Quanto custa o GradeLeve?",
    answer:
      "Planos, preços, modalidades de acesso e condições de contratação ainda estão em definição. Enquanto isso, você pode explorar a proposta da plataforma e a simulação administrativa sem precisar cadastrar cartão ou criar conta.",
    featuredOnLanding: true,
  },
  {
    id: "onboarding-minimo",
    category: "Implantação",
    question: "Preciso cadastrar todos os pacientes e profissionais logo no primeiro acesso?",
    answer:
      "Não. A configuração inicial foi desenhada para pedir apenas os dados da clínica e seus dias e horários de funcionamento. Os demais cadastros e importações acontecem depois, no ritmo da equipe.",
  },
  {
    id: "capacidade-insuficiente",
    category: "Agenda e admissão",
    question: "O que acontece quando um novo paciente não cabe na grade atual?",
    answer:
      "Em vez de ignorar restrições ou inventar vagas, a proposta é diagnosticar onde falta capacidade por especialidade e apresentar alternativas para análise — como ampliar carga, avaliar remanejamento, oferta parcial ou início posterior.",
  },
  {
    id: "papeis-acesso",
    category: "Produto",
    question: "Como funcionam os níveis de acesso da equipe?",
    answer:
      "O modelo previsto começa com Gestor e até três Gerentes com permissões configuráveis pela clínica, além de regras de confirmação por nível de impacto das alterações na agenda.",
  },
  {
    id: "integracoes-mensagens",
    category: "Dados e IA",
    question: "O GradeLeve já possui integração com WhatsApp Business ou e-mail?",
    answer:
      "Não. Integrações de comunicação externa com WhatsApp Business e e-mail fazem parte de etapas posteriores do planejamento e não são dependência do núcleo de agenda.",
  },
];

export const LANDING_FAQ_ITEMS = FAQ_ITEMS.filter(
  (item) => item.featuredOnLanding
);

export const FAQ_CATEGORIES: Array<FaqItem["category"]> = [
  "Produto",
  "Implantação",
  "Agenda e admissão",
  "Dados e IA",
  "Contratação",
];
