interface GradeLeveLogoProps {
  variant?: "light" | "dark";
  size?: "sm" | "md";
}

/**
 * Provisional original wordmark + minimal rounded-grid & connected-node mark.
 * Subtle nod to weekly schedule structure and connected scheduling logic
 * without literal clinical/brain/puzzle-piece clichés.
 */
export function GradeLeveLogo({
  variant = "light",
  size = "md",
}: GradeLeveLogoProps) {
  const isDark = variant === "dark";
  const iconSize = size === "sm" ? 26 : 30;

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="28"
          height="28"
          rx="9"
          fill={isDark ? "#155D49" : "#E4F4ED"}
        />
        {/* Weekly grid blocks */}
        <rect
          x="7"
          y="8"
          width="7"
          height="6"
          rx="2.5"
          fill={isDark ? "#BAF0EC" : "#155D49"}
        />
        <rect
          x="18"
          y="8"
          width="7"
          height="6"
          rx="2.5"
          fill={isDark ? "#FCFBF8" : "#10382F"}
          fillOpacity={isDark ? "0.35" : "0.22"}
        />
        <rect
          x="7"
          y="18"
          width="7"
          height="6"
          rx="2.5"
          fill={isDark ? "#FCFBF8" : "#10382F"}
          fillOpacity={isDark ? "0.35" : "0.22"}
        />
        <rect
          x="18"
          y="18"
          width="7"
          height="6"
          rx="2.5"
          fill={isDark ? "#BAF0EC" : "#2C7C66"}
        />
        {/* Subtle neural/schedule connection path between aligned slots */}
        <path
          d="M14 11C16.5 11 15.5 21 18 21"
          stroke={isDark ? "#FCFBF8" : "#10382F"}
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <circle
          cx="14"
          cy="11"
          r="1.75"
          fill={isDark ? "#FCFBF8" : "#10382F"}
        />
        <circle
          cx="18"
          cy="21"
          r="1.75"
          fill={isDark ? "#FCFBF8" : "#10382F"}
        />
      </svg>
      <span
        className={`font-medium tracking-[-0.025em] ${
          size === "sm" ? "text-lg" : "text-[1.1875rem]"
        } ${isDark ? "text-canvas" : "text-ink"}`}
      >
        GradeLeve
      </span>
    </span>
  );
}
