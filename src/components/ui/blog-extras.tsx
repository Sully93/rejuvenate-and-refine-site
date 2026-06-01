import Link from "next/link";

/** Author byline + publish/updated dates, shown under a post's H1. */
export function ArticleByline({ dateLabel }: { dateLabel: string }) {
  return (
    <div className="mt-6">
      <p className="font-sans text-sm text-warm-dark/65">
        By{" "}
        <Link
          href="/about"
          className="text-brass-label underline underline-offset-4 hover:text-brass-dark transition-colors"
        >
          Dr. Rosemarie Robledo
        </Link>
        , Founder &amp; Medical Director
      </p>
      <p className="mt-1 font-sans text-eyebrow uppercase tracking-widest text-warm-dark/45">
        {dateLabel}
      </p>
    </div>
  );
}

/** "Related treatments" internal-link block, shown before a post's booking CTA. */
export function RelatedTreatments({
  items,
}: {
  items: { label: string; href: string }[];
}) {
  return (
    <section className="bg-cream">
      <div className="mx-auto max-w-[42.5rem] px-6 pb-16">
        <div className="rounded-md border border-border bg-linen p-8">
          <p className="label mb-4">Related treatments</p>
          <ul className="space-y-2">
            {items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="group inline-flex items-center gap-2 font-sans text-body text-warm-dark hover:text-brass-label transition-colors"
                >
                  {item.label}
                  <span
                    aria-hidden="true"
                    className="text-brass transition-transform group-hover:translate-x-0.5"
                  >
                    &rarr;
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
