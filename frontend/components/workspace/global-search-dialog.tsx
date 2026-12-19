"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Calendar,
  LayoutDashboard,
  Search,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import type { Clinic } from "@/lib/workspace/types";

interface SearchResultItem {
  id: string;
  group: "Páginas" | "Pacientes" | "Profissionais" | "Pendências";
  title: string;
  subtitle: string;
  href: string;
}

interface GlobalSearchDialogProps {
  clinic: Clinic;
  open: boolean;
  onClose: () => void;
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function GlobalSearchDialog({
  clinic,
  open,
  onClose,
}: GlobalSearchDialogProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query);
    }, 100);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 10);
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      setQuery("");
      setDebouncedQuery("");
      onClose();
    };
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, [onClose]);

  const items = useMemo<SearchResultItem[]>(() => {
    const base: SearchResultItem[] = [
      {
        id: "nav-dashboard",
        group: "Páginas",
        title: "Dashboard",
        subtitle: "Indicadores e pendências da clínica",
        href: `/app/${clinic.id}/dashboard`,
      },
      {
        id: "nav-schedule",
        group: "Páginas",
        title: "Agenda da clínica",
        subtitle: `Versão ${clinic.scheduleVersion.version} · grade semanal interativa`,
        href: `/app/${clinic.id}/schedule`,
      },
      {
        id: "nav-patients-new",
        group: "Páginas",
        title: "Novo paciente (IA ou formulário)",
        subtitle: "Admissão otimizada ou alocação manual",
        href: `/app/${clinic.id}/patients/new`,
      },
      {
        id: "nav-optimization",
        group: "Páginas",
        title: "Otimização e propostas",
        subtitle: "Execuções do motor e decisões pendentes",
        href: `/app/${clinic.id}/optimization`,
      },
      {
        id: "nav-import",
        group: "Páginas",
        title: "Importação assistida",
        subtitle: "CSV, XLSX, PDF e DOCX com revisão de flags",
        href: `/app/${clinic.id}/import`,
      },
      {
        id: "nav-settings-users",
        group: "Páginas",
        title: "Usuários e permissões",
        subtitle: "Gestor, gerentes (máx. 3) e delegação",
        href: `/app/${clinic.id}/settings/users`,
      },
      {
        id: "nav-settings-trash",
        group: "Páginas",
        title: "Auditoria e lixeira (30 dias)",
        subtitle: "Histórico e recuperação revalidada",
        href: `/app/${clinic.id}/settings/trash`,
      },
      {
        id: "nav-clinics",
        group: "Páginas",
        title: "Trocar ou criar clínica",
        subtitle: "Seletor multi-clínica e configuração inicial",
        href: "/app/clinics",
      },
      ...clinic.patients.map((p) => ({
        id: `pat-${p.id}`,
        group: "Pacientes" as const,
        title: p.name,
        subtitle: `Ficha central · ${p.requirements.reduce((s, r) => s + r.hoursPerWeek, 0)} h/semana`,
        href: `/app/${clinic.id}/patients/${p.id}`,
      })),
      ...clinic.professionals.map((pr) => ({
        id: `prof-${pr.id}`,
        group: "Profissionais" as const,
        title: pr.name,
        subtitle: `Ficha central · ${pr.roleTitle} (${pr.contractedHoursPerWeek} h/sem)`,
        href: `/app/${clinic.id}/professionals/${pr.id}`,
      })),
      ...clinic.pendingIssues
        .filter((i) => !i.resolved)
        .map((issue) => ({
          id: `issue-${issue.id}`,
          group: "Pendências" as const,
          title: issue.title,
          subtitle: `${issue.origin} · prioridade ${issue.priority}`,
          href: issue.targetPath,
        })),
    ];

    const q = normalize(debouncedQuery.trim());
    if (!q) return base.slice(0, 10);

    return base
      .filter(
        (item) =>
          normalize(item.title).includes(q) ||
          normalize(item.subtitle).includes(q) ||
          normalize(item.group).includes(q)
      )
      .slice(0, 12);
  }, [clinic, debouncedQuery]);

  const navigate = (href: string) => {
    dialogRef.current?.close();
    router.push(href);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) =>
        items.length === 0 ? 0 : (prev + 1) % items.length
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) =>
        items.length === 0 ? 0 : (prev - 1 + items.length) % items.length
      );
    } else if (event.key === "Enter" && items[activeIndex]) {
      event.preventDefault();
      navigate(items[activeIndex]!.href);
    }
  };

  const renderIcon = (group: SearchResultItem["group"]) => {
    switch (group) {
      case "Pacientes":
        return <Users className="h-4 w-4 text-primary" aria-hidden="true" />;
      case "Profissionais":
        return <UserCheck className="h-4 w-4 text-primary" aria-hidden="true" />;
      case "Pendências":
        return (
          <AlertCircle className="h-4 w-4 text-warning" aria-hidden="true" />
        );
      default:
        return (
          <Calendar className="h-4 w-4 text-secondary" aria-hidden="true" />
        );
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label="Busca global da clínica"
      className="workspace-modal-dialog"
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          dialogRef.current?.close();
        }
      }}
    >
      <div className="flex flex-col">
        <div className="flex items-center gap-3 border-b border-rule/80 px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder={`Buscar em ${clinic.name}...`}
            aria-label="Buscar pacientes, profissionais, pendências ou páginas"
            className="w-full bg-transparent text-[0.96875rem] text-ink placeholder:text-secondary/70 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Fechar busca"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-secondary hover:bg-stone hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2" role="listbox" aria-label="Resultados da busca">
          {items.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-secondary">
              Nenhum resultado autorizado encontrado para “{debouncedQuery}”.
            </div>
          ) : (
            <ul className="space-y-1">
              {items.map((item, index) => {
                const isActive = index === activeIndex;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => navigate(item.href)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                        isActive ? "bg-stage-base/80 text-ink" : "hover:bg-stone"
                      }`}
                    >
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-stone">
                        {item.id === "nav-dashboard" ? (
                          <LayoutDashboard
                            className="h-4 w-4 text-primary"
                            aria-hidden="true"
                          />
                        ) : (
                          renderIcon(item.group)
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">
                          {item.title}
                        </p>
                        <p className="truncate text-xs text-secondary">
                          {item.subtitle}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-stone px-2.5 py-0.5 text-[0.6875rem] font-medium text-secondary">
                        {item.group}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-rule/75 bg-stone/50 px-4 py-2 text-[0.6875rem] text-secondary">
          <span>Escopo restrito à clínica ativa</span>
          <span>Use ↑ ↓ para navegar · Enter para abrir · Esc para fechar</span>
        </div>
      </div>
    </dialog>
  );
}
