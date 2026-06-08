interface SectionHeadingProps {
  label?: string;
  title: string;
  subtitle?: string;
  centered?: boolean;
  light?: boolean;
  /** Eyebrow accent color. "terracotta" is the seasonal-campaign variant. */
  accent?: "brass" | "terracotta";
  /** Render a brass diamond divider above the eyebrow (decorative flourish). */
  ornament?: boolean;
}

export function SectionHeading({
  label,
  title,
  subtitle,
  centered = true,
  light = false,
  accent = "brass",
  ornament = false,
}: SectionHeadingProps) {
  const labelColor = light
    ? "text-cream/50"
    : accent === "terracotta"
      ? "text-terracotta"
      : "text-brass";
  return (
    <div className={centered ? "text-center" : ""}>
      {ornament && (
        <div
          className={`mb-4 flex max-w-[8.75rem] items-center gap-3.5 ${
            centered ? "mx-auto" : ""
          }`}
          aria-hidden="true"
        >
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-brass" />
          <span className="size-1.5 rotate-45 bg-brass/85" />
          <span className="h-px flex-1 bg-gradient-to-r from-brass to-transparent" />
        </div>
      )}
      {label && (
        <p
          className={`font-sans text-eyebrow font-medium uppercase tracking-widest mb-3 ${labelColor}`}
        >
          {label}
        </p>
      )}
      <h2
        className={`font-serif text-section font-normal ${
          light ? "text-cream" : "text-warm-dark"
        }`}
      >
        {title}
      </h2>
      {subtitle && (
        <p
          className={`font-sans text-lead mt-3 max-w-2xl ${
            centered ? "mx-auto" : ""
          } ${light ? "text-cream/70" : "text-warm-dark/70"}`}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}
