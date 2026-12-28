interface EconiqLogoProps {
  size?: number;
  className?: string;
}

/**
 * SpendZ geometric mark: open emerald donut ring with a detached coral slice
 * highlighting top expense insight.
 */
export function EconiqLogo({ size = 40, className = '' }: EconiqLogoProps) {
  return (
    <img
      src="/icon-512x512.png"
      alt="SpendZ logo"
      width={size}
      height={size}
      className={className}
      style={{
        width: size,
        height: size,
        borderRadius: '23%',
        objectFit: 'cover',
        display: 'block',
      }}
    />
  );
}
