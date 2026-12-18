"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { GradeLeveLogo } from "@/components/brand/gradeleve-logo";
import { ButtonLink } from "@/components/ui/button";

const NAV_LINKS = [
  { label: "Produto", href: "/#produto" },
  { label: "Como funciona", href: "/#como-funciona" },
  { label: "Preços", href: "/pricing" },
  { label: "Dúvidas", href: "/faq" },
] as const;

export function MarketingHeader() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const openMenu = () => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) {
      dialog.showModal();
      setMenuOpen(true);
    }
  };

  const closeMenu = () => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (dialog.open) {
      dialog.close();
    }
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      setMenuOpen(false);
      triggerRef.current?.focus();
    };

    dialog.addEventListener("close", handleClose);
    return () => {
      dialog.removeEventListener("close", handleClose);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-4 md:px-6">
      <div className="mx-auto flex h-[68px] max-w-[1280px] items-center justify-between gap-4 rounded-[20px] border border-rule/70 bg-surface/95 px-4 shadow-subtle backdrop-blur-md md:h-[74px] md:px-6">
        <Link
          href="/"
          className="rounded-xl py-1 focus-visible:outline-offset-4"
          aria-label="GradeLeve — Página inicial"
        >
          <GradeLeveLogo variant="light" />
        </Link>

        <nav
          aria-label="Navegação principal"
          className="hidden items-center gap-1 lg:flex"
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-xl px-3.5 py-2 text-[0.9375rem] font-medium text-ink/85 transition-colors duration-150 hover:bg-stone hover:text-ink"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href="/login"
            className="inline-flex min-h-[44px] items-center rounded-[16px] px-3.5 text-[0.9375rem] font-medium text-ink transition-colors duration-150 hover:bg-stone"
          >
            Entrar
          </Link>
          <ButtonLink href="/#economia" variant="primary" size="compact">
            Calcule sua economia
          </ButtonLink>
        </div>

        <button
          ref={triggerRef}
          type="button"
          onClick={openMenu}
          aria-label="Abrir menu de navegação"
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation-drawer"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[14px] border border-rule bg-surface text-ink transition-colors hover:bg-stone lg:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <dialog
        ref={dialogRef}
        id="mobile-navigation-drawer"
        aria-label="Menu de navegação"
        className="mobile-nav-dialog"
        onClick={(event) => {
          if (event.target === dialogRef.current) {
            closeMenu();
          }
        }}
      >
        <div className="flex h-full flex-col justify-between p-6">
          <div>
            <div className="flex items-center justify-between border-b border-rule/80 pb-4">
              <Link
                href="/"
                onClick={closeMenu}
                aria-label="GradeLeve — Página inicial"
              >
                <GradeLeveLogo variant="light" size="sm" />
              </Link>
              <button
                type="button"
                onClick={closeMenu}
                aria-label="Fechar menu de navegação"
                className="inline-flex h-11 w-11 items-center justify-center rounded-[14px] border border-rule bg-surface text-ink transition-colors hover:bg-stone"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Navegação móvel" className="mt-6 flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={closeMenu}
                  className="flex min-h-[48px] items-center rounded-2xl px-4 text-[1.0625rem] font-medium text-ink transition-colors hover:bg-stone"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href="/calculator"
                onClick={closeMenu}
                className="flex min-h-[48px] items-center rounded-2xl px-4 text-[1.0625rem] font-medium text-ink transition-colors hover:bg-stone"
              >
                Calculadora completa
              </Link>
            </nav>
          </div>

          <div className="flex flex-col gap-3 border-t border-rule/80 pt-5">
            <ButtonLink
              href="/#economia"
              variant="primary"
              size="md"
              onClick={closeMenu}
              className="w-full"
            >
              Calcule sua economia
            </ButtonLink>
            <ButtonLink
              href="/login"
              variant="outline"
              size="md"
              onClick={closeMenu}
              className="w-full"
            >
              Entrar
            </ButtonLink>
          </div>
        </div>
      </dialog>
    </header>
  );
}
