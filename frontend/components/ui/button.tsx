import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

export type ButtonVariant = "primary" | "outline" | "ghost" | "on-dark";
export type ButtonSize = "md" | "compact";

const BASE_CLASSES =
  "inline-flex items-center justify-center gap-2 font-medium transition-colors duration-150 select-none cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-canvas hover:bg-primary-hover active:bg-primary-active",
  outline:
    "border-[1.5px] border-ink/85 bg-transparent text-ink hover:bg-stone active:bg-stage-base/60",
  ghost:
    "bg-transparent text-ink hover:bg-stone/90 active:bg-stone",
  "on-dark":
    "bg-canvas text-ink hover:bg-mint active:bg-stage-base",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: "min-h-[50px] px-5 py-3 rounded-[20px] text-[1rem] leading-[1.35]",
  compact: "min-h-[44px] px-4 py-2.5 rounded-[16px] text-[0.9375rem] leading-[1.35]",
};

export function buttonClasses(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  className = ""
): string {
  return `${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`.trim();
}

interface ButtonProps extends ComponentPropsWithoutRef<"button"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses(variant, size, className)}
      {...props}
    >
      {children}
    </button>
  );
}

interface ButtonLinkProps {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
  onClick?: () => void;
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className = "",
  children,
  onClick,
}: ButtonLinkProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={buttonClasses(variant, size, className)}
    >
      {children}
    </Link>
  );
}
