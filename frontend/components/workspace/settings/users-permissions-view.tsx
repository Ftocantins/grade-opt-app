"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  MAX_MANAGERS_PER_CLINIC,
  useWorkspace,
} from "@/lib/workspace/store";
import type { Clinic } from "@/lib/workspace/types";
import { SettingsTabs } from "./settings-tabs";

/**
 * Users, Permissions & High-Impact Delegation view (Jornada D08 & D15):
 * - Enforces maximum 3 Gerentes per clinic.
 * - Granular per-manager permissions matrix.
 * - Permanent-until-revoked high-impact delegation recording actor & timestamp.
 */
export function UsersPermissionsView({ clinic }: { clinic: Clinic }) {
  const {
    inviteClinicManager,
    updateMemberPermissions,
    toggleMemberHighImpactDelegation,
    removeClinicManager,
  } = useWorkspace();

  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const managersCount = clinic.members.filter(
    (m) => m.role === "gerente"
  ).length;
  const atManagerLimit = managersCount >= MAX_MANAGERS_PER_CLINIC;

  const handleInvite = (event: FormEvent) => {
    event.preventDefault();
    const res = inviteClinicManager(clinic.id, {
      name: inviteName,
      email: inviteEmail,
    });
    setFeedback(res);
    if (res.ok) {
      setInviteName("");
      setInviteEmail("");
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold tracking-[0.06em] text-primary uppercase">
          Governança e acessos · D08 / D15
        </p>
        <h1 className="type-heading-sm mt-1 text-ink">
          Usuários e permissões
        </h1>
        <p className="mt-1 text-sm text-secondary">
          Modelo inicial com Gestor e até {MAX_MANAGERS_PER_CLINIC} Gerentes por
          clínica. A delegação específica de alto impacto permanece ativa até
          revogação explícita.
        </p>
      </header>

      <SettingsTabs clinicId={clinic.id} />

      {feedback ? (
        <div
          role="status"
          className={`rounded-2xl border px-4 py-3 text-xs font-medium ${
            feedback.ok
              ? "border-primary/25 bg-stage-base/60 text-ink"
              : "border-error/30 bg-[#FDF3F2] text-error"
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      {/* Invite manager form */}
      <form
        onSubmit={handleInvite}
        className="rounded-[28px] border border-rule/80 bg-surface p-6 shadow-subtle"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-ink">
              Convidar Gerente por e-mail
            </h2>
            <p className="text-xs text-secondary">
              Simulação local: convites reais serão disparados via Supabase Auth.
            </p>
          </div>
          <span
            className={`tabular-nums rounded-full px-3 py-1 text-xs font-semibold ${
              atManagerLimit
                ? "bg-warning/15 text-warning"
                : "bg-stage-base text-primary"
            }`}
          >
            {managersCount} / {MAX_MANAGERS_PER_CLINIC} gerentes
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <input
            type="text"
            value={inviteName}
            onChange={(e) => setInviteName(e.target.value)}
            placeholder="Nome do gerente"
            aria-label="Nome do gerente"
            disabled={atManagerLimit}
            className="min-h-[44px] rounded-xl border border-control-border bg-canvas px-3 text-sm text-ink disabled:opacity-55"
          />
          <input
            type="email"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="gerente@clinica.exemplo"
            aria-label="E-mail do gerente"
            disabled={atManagerLimit}
            className="min-h-[44px] rounded-xl border border-control-border bg-canvas px-3 text-sm text-ink disabled:opacity-55"
          />
          <Button
            type="submit"
            variant="primary"
            size="compact"
            disabled={atManagerLimit}
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            {atManagerLimit ? "Limite atingido" : "Convidar gerente"}
          </Button>
        </div>
      </form>

      {/* Members permissions matrix */}
      <section className="space-y-4">
        {clinic.members.map((member) => {
          const isGestor = member.role === "gestor";
          return (
            <article
              key={member.id}
              className="rounded-[24px] border border-rule/80 bg-surface p-5 shadow-subtle"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-ink">
                      {member.name}
                    </h3>
                    <span className="rounded-full bg-stage-base px-2.5 py-0.5 text-xs font-semibold text-primary capitalize">
                      {member.role}
                    </span>
                  </div>
                  <p className="text-xs text-secondary">{member.email}</p>
                </div>

                {!isGestor ? (
                  <button
                    type="button"
                    onClick={() => {
                      const res = removeClinicManager(clinic.id, member.id);
                      setFeedback(res);
                    }}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-error/30 px-3 text-xs font-medium text-error hover:bg-[#FDF3F2] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Revogar acesso
                  </button>
                ) : null}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-rule/75 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                {(
                  [
                    ["editClinic", "Editar dados da clínica"],
                    ["manageRecords", "Gerenciar cadastros"],
                    ["approveLowImpact", "Aprovar baixo impacto"],
                    ["approveMediumImpact", "Aprovar médio impacto"],
                  ] as const
                ).map(([permKey, label]) => (
                  <label
                    key={permKey}
                    className="flex items-center gap-2 rounded-xl border border-rule/75 bg-canvas px-3 py-2.5 text-xs text-ink"
                  >
                    <input
                      type="checkbox"
                      disabled={isGestor}
                      checked={member.permissions[permKey]}
                      onChange={(e) =>
                        updateMemberPermissions(clinic.id, member.id, {
                          ...member.permissions,
                          [permKey]: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#155d49]"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              {!isGestor ? (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-stage-base/45 px-4 py-3 text-xs">
                  <div className="flex items-start gap-2">
                    <ShieldCheck
                      className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-semibold text-ink">
                        Delegação específica de alto impacto (permanente até
                        revogação)
                      </p>
                      <p className="text-secondary">
                        {member.highImpactDelegation
                          ? `Ativa — concedida por ${member.delegatedBy ?? "Gestor"} em ${new Date(member.delegatedAt ?? member.invitedAt).toLocaleDateString("pt-BR")}.`
                          : "Inativa — alterações de alto impacto exigem aprovação prévia do Gestor."}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const res = toggleMemberHighImpactDelegation(
                        clinic.id,
                        member.id
                      );
                      setFeedback(res);
                    }}
                    className={`min-h-[36px] shrink-0 rounded-xl px-3.5 text-xs font-semibold cursor-pointer ${
                      member.highImpactDelegation
                        ? "border border-error/35 bg-surface text-error hover:bg-[#FDF3F2]"
                        : "bg-primary text-canvas hover:bg-primary-hover"
                    }`}
                  >
                    {member.highImpactDelegation
                      ? "Revogar delegação"
                      : "Conceder delegação"}
                  </button>
                </div>
              ) : null}
            </article>
          );
        })}
      </section>
    </div>
  );
}
