/*
 * Markenelemente. Das kreisrunde O aus dem POLOPLAST-Logo ist das Leitmotiv –
 * gelesen als Rohrquerschnitt. Proportion aus dem Logo gemessen:
 * Wandstärke ≈ 24 % des Außendurchmessers (Innen ≈ 52 %).
 */

/** Logo als Maske: Farbe folgt dem Token --color-brand (Dunkelmodus: hell). */
export function Logo({ height = 28 }: { height?: number }) {
  return (
    <span
      className="brand-logo"
      role="img"
      aria-label="POLOPLAST"
      style={{ height, width: Math.round(height * 5.128) }}
    />
  );
}

/** Ring im Logo-Verhältnis. viewBox 100: Außenradius 50, Wand 24. */
export function Ring({ size, className }: { size?: number | string; className?: string }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
    >
      <circle className="ring-core" cx="50" cy="50" r="26" fill="currentColor" />
      <circle className="ring-wall" cx="50" cy="50" r="38" fill="none" stroke="currentColor" strokeWidth="24" />
    </svg>
  );
}
