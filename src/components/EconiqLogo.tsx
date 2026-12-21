interface EconiqLogoProps {
  size?: number;
  className?: string;
}

/**
 * Concept A: "Fatia do E" (Donut ring forming an open C/Q with a detached coral slice).
 */
export function EconiqLogo({ size = 40, className = '' }: EconiqLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      className={className}
      aria-label="Econiq logo"
    >
      <rect width="128" height="128" rx="30" fill="#0C2920" />
      <path
        d="M 103.8 66 A 40 40 0 1 1 60 24.2"
        stroke="#2DD4A0"
        strokeWidth="18"
        strokeLinecap="round"
      />
      <path
        d="M 76 22.8 A 40 40 0 0 1 107.2 54"
        stroke="#FF7A66"
        strokeWidth="18"
        strokeLinecap="round"
      />
    </svg>
  );
}
