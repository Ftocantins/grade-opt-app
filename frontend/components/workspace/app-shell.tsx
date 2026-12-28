"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { LogoutButton } from "@/lib/auth/session-boundary";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  Calendar,
  ChevronDown,
  FileUp,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { GradeLeveLogo } from "@/components/brand/gradeleve-logo";
import { useWorkspace } from "@/lib/workspace/store";
import type { Clinic } from "@/lib/workspace/types";
import { GlobalSearchDialog } from "./global-search-dialog";
import { AiAssistantPanel } from "./ai-assistant-panel";

interface AppShellProps {
  clinic: Clinic;
  children: ReactNode;
}

interface NavItem {
  label: string;
  segment: string;
  icon: typeof LayoutDashboard;
  badge?: number;
}

export function AppShell({ clinic, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    clinics,
    activeRole,
    managerHasHighImpactDelegation,
    sidebarCollapsed,
    setRole,
    toggleDelegation,
    toggleSidebar,
    switchClinic,
    resetDemoData,
  } = useWorkspace();

  const [searchOpen, setSearchOpen] = useState(false);
  const [clinicMenuOpen, setClinicMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const drawerRef = useRef<HTMLDialogElement>(null);
  const clinicMenuRef = useRef<HTMLDivElement>(null);

  const openIssues = clinic.pendingIssues.filter((i) => !i.resolved).length;
  const pendingProps = clinic.proposals.filter(
    (p) => p.status === "pending" || p.status === "awaiting_manager"
  ).length;

  const navItems: NavItem[] = [
    {
      label: "Dashboard",
      segment: "dashboard",
      icon: LayoutDashboard,
      badge: openIssues > 0 ? openIssues : undefined,
    },
    {
      label: "Agenda",
      segment: "schedule",
      icon: Calendar,
    },
    {
      label: "Pacientes",
      segment: "patients",
      icon: Users,
    },
    {
      label: "Profissionais",
      segment: "professionals",
      icon: UserCheck,
    },
    {
      label: "Otimização",
      segment: "optimization",
      icon: Sparkles,
      badge: pendingProps > 0 ? pendingProps : undefined,
    },
    {
      label: "Importação",
      segment: "import",
      icon: FileUp,
    },
    {
      label: "Configurações",
      segment: "settings",
      icon: Settings,
    },
  ];

  // Global Ctrl/Cmd+K shortcut
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  // Close clinic switcher on outside click
  useEffect(() => {
    if (!clinicMenuOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (
        clinicMenuRef.current &&
        !clinicMenuRef.current.contains(event.target as Node)
      ) {
        setClinicMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [clinicMenuOpen]);

  // Mobile native <dialog> drawer lifecycle
  const openMobileDrawer = () => {
    const dialog = drawerRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      setMobileMenuOpen(true);
    }
  };

  const closeMobileDrawer = () => {
    const dialog = drawerRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
  };

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;
    const handleClose = () => setMobileMenuOpen(false);
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, []);

  const handleSelectClinic = (nextId: string) => {
    switchClinic(nextId);
    setClinicMenuOpen(false);
    const currentSection =
      pathname.split("/")[3] ||
      (activeRole === "gerente" ? "schedule" : "dashboard");
    router.push(`/app/${nextId}/${currentSection}`);
  };

  const renderNavLinks = (collapsed: boolean, onNavigate?: () => void) => (
    <ul className="space-y-1">
      {navItems.map((item) => {
        const href = `/app/${clinic.id}/${item.segment}`;
        const isActive =
          pathname === href || pathname.startsWith(`${href}/`);
        const Icon = item.icon;
        return (
          <li key={item.segment}>
            <Link
              href={href}
              onClick={onNavigate}
              title={collapsed ? item.label : undefined}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-[42px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-stage-base text-primary"
                  : "text-secondary hover:bg-stone hover:text-ink"
              } ${collapsed ? "justify-center px-2" : ""}`}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              {!collapsed ? (
                <>
                  <span className="truncate">{item.label}</span>
                  {item.badge !== undefined ? (
                    <span className="tabular-nums ml-auto rounded-full bg-primary/12 px-2 py-0.5 text-[0.6875rem] font-semibold text-primary">
                      {item.badge}
                    </span>
                  ) : null}
                </>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="flex min-h-dvh bg-canvas text-ink">
      {/* Collapsible desktop sidebar */}
      <aside
        aria-label="Navegação do workspace"
        className={`hidden shrink-0 flex-col border-r border-rule/80 bg-surface transition-[width] duration-150 lg:flex ${
          sidebarCollapsed ? "w-[76px]" : "w-[260px]"
        }`}
      >
        <div
          className={`flex h-[68px] items-center border-b border-rule/70 px-4 ${
            sidebarCollapsed ? "justify-center" : "justify-between"
          }`}
        >
          <Link
            href={`/app/${clinic.id}/dashboard`}
            aria-label="GradeLeve — Ir ao dashboard"
            className="rounded-xl py-1"
          >
            {sidebarCollapsed ? (
              <svg
                width="28"
                height="28"
                viewBox="0 0 32 32"
                fill="none"
                aria-hidden="true"
              >
                <rect x="2" y="2" width="28" height="28" rx="9" fill="#E4F4ED" />
                <rect x="7" y="8" width="7" height="6" rx="2.5" fill="#155D49" />
                <rect x="18" y="8" width="7" height="6" rx="2.5" fill="#10382F" fillOpacity="0.22" />
                <rect x="7" y="18" width="7" height="6" rx="2.5" fill="#10382F" fillOpacity="0.22" />
                <rect x="18" y="18" width="7" height="6" rx="2.5" fill="#2C7C66" />
                <path
                  d="M14 11C16.5 11 15.5 21 18 21"
                  stroke="#10382F"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <GradeLeveLogo variant="light" size="sm" />
            )}
          </Link>

          {!sidebarCollapsed ? (
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label="Recolher menu lateral"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-secondary hover:bg-stone hover:text-ink cursor-pointer"
            >
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="flex flex-1 flex-col justify-between p-3">
          <div className="space-y-4">
            {sidebarCollapsed ? (
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label="Expandir menu lateral"
                title="Expandir menu lateral"
                className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl text-secondary hover:bg-stone hover:text-ink cursor-pointer"
              >
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}

            <Link
              href={`/app/${clinic.id}/patients/new`}
              title={sidebarCollapsed ? "Novo paciente / atendimento" : undefined}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-[14px] bg-primary text-sm font-medium text-canvas transition-colors hover:bg-primary-hover ${
                sidebarCollapsed ? "px-2" : "px-3.5"
              }`}
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!sidebarCollapsed ? <span>Novo paciente</span> : null}
            </Link>

            <nav aria-label="Menu principal">{renderNavLinks(sidebarCollapsed)}</nav>
          </div>

          <div className="space-y-2 border-t border-rule/70 pt-3">
            {!sidebarCollapsed ? (
              <div className="rounded-xl bg-stone/75 px-3 py-2.5 text-[0.6875rem] leading-relaxed text-secondary">
                <p className="font-semibold text-ink">Modo protótipo</p>
                <p>Dados sintéticos locais. Nenhuma informação real.</p>
              </div>
            ) : null}
            <Link
              href="/"
              className={`flex min-h-[38px] items-center gap-2.5 rounded-xl px-3 text-xs font-medium text-secondary hover:bg-stone hover:text-ink ${
                sidebarCollapsed ? "justify-center px-2" : ""
              }`}
              title={sidebarCollapsed ? "Voltar ao site público" : undefined}
            >
              <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!sidebarCollapsed ? <span>Voltar ao site público</span> : null}
            </Link>
          </div>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between gap-3 border-b border-rule/80 bg-surface/95 px-4 backdrop-blur-md md:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={openMobileDrawer}
              aria-label="Abrir menu lateral"
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rule bg-surface text-ink hover:bg-stone lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            {/* Clinic switcher */}
            <div className="relative" ref={clinicMenuRef}>
              <button
                type="button"
                onClick={() => setClinicMenuOpen((prev) => !prev)}
                aria-expanded={clinicMenuOpen}
                aria-haspopup="menu"
                className="flex min-h-[40px] max-w-[260px] items-center gap-2 rounded-xl border border-rule/80 bg-canvas px-3 text-left text-sm font-medium text-ink transition-colors hover:bg-stone sm:max-w-[320px] cursor-pointer"
              >
                <Building2
                  className="h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span className="truncate">{clinic.name}</span>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-secondary"
                  aria-hidden="true"
                />
              </button>

              {clinicMenuOpen ? (
                <div
                  role="menu"
                  aria-label="Selecionar clínica"
                  className="absolute left-0 mt-2 w-[300px] overflow-hidden rounded-2xl border border-rule bg-surface p-1.5 shadow-floating"
                >
                  <p className="px-3 py-1.5 text-[0.6875rem] font-semibold tracking-[0.04em] text-secondary uppercase">
                    Clínicas sintéticas
                  </p>
                  {clinics.map((c) => {
                    const active = c.id === clinic.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        role="menuitem"
                        onClick={() => handleSelectClinic(c.id)}
                        className={`flex w-full flex-col rounded-xl px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                          active
                            ? "bg-stage-base/80 font-semibold text-primary"
                            : "text-ink hover:bg-stone"
                        }`}
                      >
                        <span className="truncate">{c.name}</span>
                        <span className="text-[0.6875rem] font-normal text-secondary">
                          {c.patients.length} pacientes · {c.professionals.length}{" "}
                          prof.
                        </span>
                      </button>
                    );
                  })}
                  <div className="my-1 border-t border-rule/75" />
                  <Link
                    href="/app/clinics/new"
                    role="menuitem"
                    onClick={() => setClinicMenuOpen(false)}
                    className="flex min-h-[40px] items-center gap-2 rounded-xl px-3 text-sm font-medium text-primary hover:bg-stage-base/60"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Configurar nova clínica
                  </Link>
                  <Link
                    href="/app/clinics"
                    role="menuitem"
                    onClick={() => setClinicMenuOpen(false)}
                    className="flex min-h-[38px] items-center rounded-xl px-3 text-xs font-medium text-secondary hover:bg-stone hover:text-ink"
                  >
                    Ver todas as clínicas
                  </Link>
                </div>
              ) : null}
            </div>

            {/* Global search trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Abrir busca global (Ctrl+K)"
              className="hidden min-h-[40px] items-center gap-2 rounded-xl border border-rule/80 bg-canvas px-3 text-sm text-secondary transition-colors hover:border-control-border hover:text-ink md:inline-flex cursor-pointer"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Buscar...</span>
              <kbd className="ml-2 rounded-md border border-rule bg-surface px-1.5 py-0.5 text-[0.6875rem] text-secondary">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <LogoutButton />
            {/* Role preview toggle (D08/D09: Gestor vs Gerente) */}
            <div
              role="group"
              aria-label="Simular papel de acesso"
              className="hidden items-center rounded-xl border border-rule bg-stone p-0.5 sm:inline-flex"
            >
              <button
                type="button"
                onClick={() => setRole("gestor")}
                aria-pressed={activeRole === "gestor"}
                className={`rounded-[10px] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  activeRole === "gestor"
                    ? "bg-surface text-ink shadow-subtle"
                    : "text-secondary hover:text-ink"
                }`}
              >
                Gestor
              </button>
              <button
                type="button"
                onClick={() => setRole("gerente")}
                aria-pressed={activeRole === "gerente"}
                className={`rounded-[10px] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  activeRole === "gerente"
                    ? "bg-surface text-ink shadow-subtle"
                    : "text-secondary hover:text-ink"
                }`}
              >
                Gerente
              </button>
            </div>

            {activeRole === "gerente" ? (
              <button
                type="button"
                onClick={toggleDelegation}
                aria-pressed={managerHasHighImpactDelegation}
                title="Alternar delegação específica de alto impacto (D15)"
                className={`hidden rounded-xl border px-2.5 py-1.5 text-[0.6875rem] font-medium xl:inline-flex cursor-pointer ${
                  managerHasHighImpactDelegation
                    ? "border-primary/40 bg-stage-base text-primary"
                    : "border-rule bg-surface text-secondary hover:text-ink"
                }`}
              >
                {managerHasHighImpactDelegation
                  ? "Delegação ativa"
                  : "Sem delegação"}
              </button>
            ) : null}

            <button
              type="button"
              onClick={resetDemoData}
              title="Restaurar dados sintéticos iniciais"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-rule bg-surface px-2.5 text-xs font-medium text-secondary transition-colors hover:bg-stone hover:text-ink cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden xl:inline">Restaurar demo</span>
            </button>
          </div>
        </header>

        <main
          id="conteudo-principal"
          className="flex-1 px-4 py-6 pb-24 sm:px-6 md:px-8"
        >
          <div className="mx-auto max-w-[1440px]">{children}</div>
        </main>
      </div>

      {/* Mobile navigation drawer */}
      <dialog
        ref={drawerRef}
        aria-label="Menu de navegação do workspace"
        className="workspace-drawer-dialog"
        onClick={(event) => {
          if (event.target === drawerRef.current) {
            closeMobileDrawer();
          }
        }}
      >
        <div className="flex h-full flex-col justify-between p-5">
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-rule/75 pb-4">
              <GradeLeveLogo variant="light" size="sm" />
              <button
                type="button"
                onClick={closeMobileDrawer}
                aria-label="Fechar menu lateral"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rule text-ink hover:bg-stone"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <Link
              href={`/app/${clinic.id}/patients/new`}
              onClick={closeMobileDrawer}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-[14px] bg-primary px-4 text-sm font-medium text-canvas hover:bg-primary-hover"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Novo paciente
            </Link>

            <nav aria-label="Menu móvel do workspace">
              {renderNavLinks(false, closeMobileDrawer)}
            </nav>
          </div>

          <div className="space-y-3 border-t border-rule/75 pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-secondary">Papel simulado:</span>
              <div className="inline-flex rounded-lg border border-rule bg-stone p-0.5">
                <button
                  type="button"
                  onClick={() => setRole("gestor")}
                  className={`rounded-md px-2 py-1 text-xs font-medium ${
                    activeRole === "gestor" ? "bg-surface text-ink" : "text-secondary"
                  }`}
                >
                  Gestor
                </button>
                <button
                  type="button"
                  onClick={() => setRole("gerente")}
                  className={`rounded-md px-2 py-1 text-xs font-medium ${
                    activeRole === "gerente" ? "bg-surface text-ink" : "text-secondary"
                  }`}
                >
                  Gerente
                </button>
              </div>
            </div>
            <Link
              href="/"
              onClick={closeMobileDrawer}
              className="flex min-h-[40px] items-center justify-center rounded-xl border border-rule text-xs font-medium text-secondary hover:bg-stone hover:text-ink"
            >
              Voltar ao site público
            </Link>
          </div>
        </div>
      </dialog>

      <GlobalSearchDialog
        clinic={clinic}
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
      />

      <AiAssistantPanel clinic={clinic} />
    </div>
  );
}
