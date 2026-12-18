import { AlertCircle, ArrowRight, CalendarClock, UserPlus } from "lucide-react";

const ALTERNATIVES = [
  {
    title: "Ampliar carga de Fonoaudiologia",
    detail: "+1 h/semana na janela de quarta-feira à tarde (exige aprovação).",
    badge: "Capacidade",
  },
  {
    title: "Avaliar início posterior",
    detail: "Primeira janela compatível prevista em 2 semanas, sujeita a confirmação.",
    badge: "Horizonte",
  },
  {
    title: "Oferta parcial inicial",
    detail: "Atender Psicologia imediatamente e manter Fonoaudiologia em pendência.",
    badge: "Decisão da equipe",
  },
] as const;

/**
 * Illustrative admission & alternatives mockup ("Um novo paciente, mais clareza para decidir").
 * Explicitly shows decision support under insufficient capacity without implying
 * automatic publication or guaranteed slots.
 */
export function AdmissionPreview() {
  return (
    <div className="product-atmosphere-soft rounded-[32px] p-4 sm:rounded-[40px] sm:p-6 md:rounded-[48px] md:p-7">
      <div className="space-y-4 rounded-[24px] border border-surface bg-surface p-5 shadow-floating sm:p-6">
        {/* Demand summary */}
        <div className="rounded-[18px] border border-rule/80 bg-canvas p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.04em] text-primary uppercase">
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Demanda de terapia · Paciente D
            </span>
            <span className="rounded-full bg-stone px-2.5 py-0.5 text-xs font-medium text-secondary">
              Exemplo ilustrativo
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <span className="rounded-lg border border-[#D6E3AF] bg-honeydew px-2.5 py-1 font-medium text-ink">
              Psicologia · 2 h/sem (encaixe viável)
            </span>
            <span className="rounded-lg border border-[#9EC8F8] bg-soft-blue/75 px-2.5 py-1 font-medium text-ink">
              Fonoaudiologia · 1 h/sem (sem janela livre)
            </span>
          </div>
        </div>

        {/* Capacity diagnostic */}
        <div className="flex items-start gap-3 rounded-[16px] border border-warning/25 bg-[#FDF8EE] p-3.5 text-xs">
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-warning"
            aria-hidden="true"
          />
          <p className="leading-relaxed text-ink">
            <strong className="font-semibold">Capacidade insuficiente em Fonoaudiologia</strong>{" "}
            para o turno solicitado. A agenda vigente permanece inalterada até a
            decisão da equipe.
          </p>
        </div>

        {/* Alternatives list */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-ink">
              Alternativas para análise
            </p>
            <span className="inline-flex items-center gap-1 text-xs text-secondary">
              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
              Nenhuma ação efetivada
            </span>
          </div>

          <ul className="mt-3 space-y-2.5">
            {ALTERNATIVES.map((item) => (
              <li
                key={item.title}
                className="flex items-start justify-between gap-3 rounded-[14px] border border-rule/80 bg-canvas p-3.5"
              >
                <div>
                  <p className="text-sm font-medium text-ink">{item.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-secondary">
                    {item.detail}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-stage-base px-2.5 py-1 text-[0.6875rem] font-medium text-primary">
                  {item.badge}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center justify-between border-t border-rule/70 pt-3 text-xs text-secondary">
          <span>Demonstração ilustrativa do produto</span>
          <span className="inline-flex items-center gap-1 font-medium text-ink">
            Revisão do responsável
            <ArrowRight className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          </span>
        </div>
      </div>
    </div>
  );
}
