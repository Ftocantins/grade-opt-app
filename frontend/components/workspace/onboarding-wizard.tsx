"use client";

import { memo, useEffect, useRef, useState } from "react";
import { ArrowRight, Minus, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { postClinic, type notices } from "@/lib/api/clinics";
import { OperatingHoursGrid } from "./availability-grid";
import { Button } from "@/components/ui/button";
import {
  creationReviewReason, initialDraft, loadDraft, recordCreationConflict, saveDraft, submissionBody,
  validateIdentity, timeZones, type Draft, type Errors, type Field,
} from "@/lib/workspace/onboarding";

const ZoneOptions = memo(function ZoneOptions() {
  return <datalist id="zones">{timeZones().map(zone => <option key={zone} value={zone} />)}</datalist>;
});

const labels = {
  name: "Nome da clínica",
  address: "Endereço",
  contact_email: "E-mail de contato",
  institutional_email: "E-mail institucional",
  professional_count_estimate: "Número de profissionais",
  timezone: "Fuso horário",
};

function RefreshSelector({ reason }: { reason: keyof typeof notices }) {
  const router = useRouter();
  useEffect(() => {
    router.replace("/app/clinics#" + reason);
  }, [router, reason]);
  return <p role="status">Atualizando suas clínicas…</p>;
}

function RetryButton({ until, retry }: { until: number; retry: () => void }) {
  const [seconds, setSeconds] = useState(() => Math.ceil((until - Date.now()) / 1000));
  useEffect(() => {
    if (!until) return;
    const timer = setInterval(() => {
      const remaining = Math.ceil((until - Date.now()) / 1000);
      setSeconds(remaining);
      if (remaining <= 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [until]);
  return <Button disabled={seconds > 0} onClick={retry}>
    {seconds > 0 ? "Tente novamente em " + seconds + " s." : "Tentar novamente"}
  </Button>;
}

export function OnboardingWizard({ userId, allowed = true, onBusy, onCommitted }: {
  userId: string; allowed?: boolean; onBusy?: (busy: boolean) => void; onCommitted?: () => void;
}) {
  const [{ draft, temporary }, setState] = useState(() => loadDraft(userId));
  const [errors, setErrors] = useState<Errors>({});
  const heading = useRef<HTMLHeadingElement>(null);
  const { step, form } = draft;
  const count = form.professional_count_estimate;

  const [requestId, setRequestId] = useState<string>();
  const [review, setReview] = useState<keyof typeof notices>();
  const [busy, setBusy] = useState(false);
  const [hoursError, setHoursError] = useState(false);
  const active = useRef<AbortController | null>(null);
  const focusInvalid = useRef(false);
  const requiredReview = review ?? creationReviewReason(userId, draft)
    ?? (!draft.pendingKey && !draft.committedClinicId && location.hash === "#confirmar-criacao" ? "lost" : null);

  useEffect(() => () => active.current?.abort(), []);

  useEffect(() => { heading.current?.focus(); }, [step]);
  useEffect(() => {
    if (!focusInvalid.current) return;
    focusInvalid.current = false;
    const first = Object.keys(labels).find(key => Object.hasOwn(errors, key));
    if (first) document.getElementById(first)?.focus();
    else if (hoursError) document.querySelector<HTMLButtonElement>("table button")?.focus();
  }, [errors, hoursError]);

  async function submit() {
    if (active.current || (!allowed && !draft.pendingKey) || (draft.retryAt ?? 0) > Date.now()) return;
    const body = draft.body ?? submissionBody(form);
    if (!body) return;
    const intent = { pendingKey: draft.pendingKey ?? crypto.randomUUID(), body };
    const pending = { ...draft, ...intent };
    // A non-sensitive marker survives reload even if the tab cannot save the draft.
    history.replaceState(history.state, "", "#confirmar-criacao");
    setState(saveDraft(userId, pending));
    const controller = new AbortController();
    active.current = controller;
    function lock(value: boolean) {
      setBusy(value);
      onBusy?.(value);
    }
    setRequestId(undefined);
    lock(true);
    const timer = setTimeout(() => {
      controller.abort();
      active.current = null;
      lock(false);
    }, 15000);
    controller.signal.addEventListener("abort", () => clearTimeout(timer), { once: true });
    const result = await postClinic(userId, intent, controller.signal);
    if (controller.signal.aborted) return;
    clearTimeout(timer);
    active.current = null;
    lock(false);
    if (result.state === "expired") return;
    if (result.state === "retry") {
      setRequestId(result.requestId);
      if (result.seconds) setState(saveDraft(userId, { ...pending, retryAt: Date.now() + result.seconds * 1000 }));
      return;
    }

    history.replaceState(history.state, "", location.pathname);
    if (result.state === "created") {
      update({ ...initialDraft, committedClinicId: result.clinicId });
      onCommitted?.();
    } else if (result.state === "review") {
      if (result.reason === "idempotency_conflict") recordCreationConflict(userId);
      else saveDraft(userId, null);
      setReview(result.reason);
    } else {
      const invalid: Errors = {};
      for (const key of Object.keys(labels) as Field[]) {
        if (result.paths.includes(key)) invalid[key] = "Revise o campo " + labels[key] + ".";
      }
      const identityError = Object.keys(invalid).length > 0;
      update({ ...initialDraft, form, targetDays: draft.targetDays, step: identityError ? 1 : 2 });
      focusInvalid.current = true;
      setErrors(invalid);
      setHoursError(!identityError);
    }
  }

  function update(next: Draft | null) {
    setState(saveDraft(userId, next));
    setErrors({});
    setHoursError(false);
  }

  function change(key: Field, value: string) {
    const next = { ...draft, form: { ...form, [key]: value } };
    setState(saveDraft(userId, next));
    if (errors[key]) {
      const remaining = { ...errors };
      delete remaining[key];
      setErrors(remaining);
    }
  }

  function adjust(delta: number) {
    const current = Number.isInteger(Number(count)) ? Number(count) : 0;
    change("professional_count_estimate", String(Math.max(0, Math.min(200, current + delta))));
  }

  function field(key: Field) {
    const estimate = key === "professional_count_estimate";
    const required = key === "name" || key === "contact_email" || key === "timezone";
    return (
      <div className="min-w-0">
        <label htmlFor={key} className="block text-sm font-medium">
          {labels[key]}{!required && <span className="font-normal text-secondary"> (opcional)</span>}
        </label>
        <div className="mt-2 flex items-center gap-1">
          {estimate && (
            <Button size="compact" variant="ghost" aria-label="Diminuir número de profissionais"
              disabled={count === "0"} onClick={() => adjust(-1)}><Minus size={18} /></Button>
          )}
          <input id={key} required={required} value={form[key]}
            type={key.endsWith("email") ? "email" : "text"}
            list={key === "timezone" ? "zones" : undefined}
            onFocus={key === "timezone" ? event => event.currentTarget.select() : undefined}
            onChange={event => change(key, event.target.value)}
            aria-invalid={!!errors[key]} aria-describedby={errors[key] ? key + "-error" : undefined}
            className="min-h-12 w-full min-w-0 rounded-2xl border border-rule bg-canvas px-4 aria-invalid:border-red-700"
            {...(estimate && {
              role: "spinbutton", inputMode: "numeric", "aria-valuemin": 0, "aria-valuemax": 200,
              "aria-valuenow": count && /^\d+$/.test(count) && Number(count) <= 200 ? Number(count) : undefined,
              onKeyDown(event) {
                if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                  event.preventDefault();
                  adjust(event.key === "ArrowUp" ? 1 : -1);
                }
              },
            })}
          />
          {estimate && (
            <Button size="compact" variant="ghost" aria-label="Aumentar número de profissionais"
              disabled={count === "200"} onClick={() => adjust(1)}><Plus size={18} /></Button>
          )}
        </div>
        {errors[key] && <p className="mt-1 text-sm text-red-800" id={key + "-error"}>{errors[key]}</p>}
      </div>
    );
  }

  if (requiredReview) return <RefreshSelector reason={requiredReview} />;
  if (draft.committedClinicId) return <p role="status">Clínica criada.</p>;
  if (busy) return <p role="status" aria-busy="true">Criando clínica…</p>;
  if (draft.pendingKey) return (
    <div className="space-y-4">
      <p role="alert">Não foi possível confirmar a criação.</p>
      {requestId && <p className="break-all text-sm">Código de suporte {requestId}</p>}
      {temporary && <p>O rascunho ficará disponível apenas nesta página.</p>}
      <RetryButton until={draft.retryAt ?? 0} retry={submit} />
    </div>
  );
  if (!allowed) return <p role="status">Criação de clínica indisponível.</p>;

  return (
    <section className="space-y-5 rounded-3xl border border-rule bg-surface p-5 shadow-subtle sm:p-8">
      <p className="text-sm font-medium text-primary">Etapa {step} de 2</p>
      <h2 ref={heading} tabIndex={-1} className="text-xl font-semibold">
        {step === 1 ? "Dados da clínica" : "Dias e horários de funcionamento"}
      </h2>
      {temporary && <p role="status">O rascunho ficará disponível apenas nesta página.</p>}
      {step === 1 ? (
        <form noValidate className="space-y-5" onSubmit={event => {
          event.preventDefault();
          const { errors } = validateIdentity(form);
          const first = Object.keys(errors)[0];
          if (first) {
            setErrors(errors);
            document.getElementById(first)?.focus();
            return;
          }
          update({ ...draft, step: 2 });
        }}>
          {Object.keys(errors).length > 0 && (
            <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
              Confira os campos indicados.
              <ul>{Object.keys(errors).map(key => (
                <li key={key}><a className="underline" href={"#" + key}>{labels[key as Field]}</a></li>
              ))}</ul>
            </div>
          )}
          {field("name")}
          {field("address")}
          <div className="grid gap-5 sm:grid-cols-2">
            {field("contact_email")}
            {field("institutional_email")}
            {field("professional_count_estimate")}
            {field("timezone")}
          </div>
          <ZoneOptions />
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-5">
            <Button variant="ghost" onClick={() => { update(null); heading.current?.focus(); }}>Descartar rascunho</Button>
            <Button type="submit">Continuar para funcionamento <ArrowRight size={18} aria-hidden="true" /></Button>
          </div>
        </form>
      ) : (
        <>
          {hoursError && <p role="alert">Revise os horários de funcionamento antes de continuar.</p>}
          <OperatingHoursGrid value={form.operating_hours} targets={draft.targetDays}
            onTargets={targetDays => update({ ...draft, targetDays })}
            onChange={operating_hours => update({ ...draft, form: { ...form, operating_hours } })} />
          <div className="flex flex-wrap justify-between gap-3">
            <Button variant="outline" onClick={() => update({ ...draft, step: 1 })}>Voltar</Button>
            <Button disabled={!form.operating_hours.length} onClick={submit}>Concluir e abrir dashboard</Button>
          </div>
        </>
      )}
    </section>
  );
}
