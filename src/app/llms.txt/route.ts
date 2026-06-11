import { SITE, DOCTOR, SERVICE_SEO, absoluteUrl } from "@/lib/seo";
import { allServices } from "@/lib/services";

// Served at /llms.txt — a plain-text summary for AI search engines
// (ChatGPT, Perplexity, AI Overviews) to cite the practice accurately.
// Generated from the same config as the rest of the site so it never drifts.
export const dynamic = "force-static";

const BLOG = [
  { title: "How Your Face Actually Ages", path: "/blog/your-face-doesnt-age-evenly" },
  { title: "Why Your Melasma Keeps Coming Back", path: "/blog/dark-spots-melasma-truth" },
  { title: "Why the Scale Lies About Your Body", path: "/blog/scale-worst-way-measure-body" },
  { title: "What Declines In Your 30s", path: "/blog/what-starts-declining-in-your-30s" },
];

export function GET() {
  const services = allServices
    .map((s) => {
      const desc = SERVICE_SEO[s.slug]?.description ?? s.subtitle ?? s.whatParagraphs[0];
      return `- [${s.h1}](${absoluteUrl(`/services/${s.slug}`)}): ${desc}`;
    })
    .join("\n");

  const articles = BLOG.map(
    (b) => `- [${b.title}](${absoluteUrl(b.path)})`,
  ).join("\n");

  const body = `# ${SITE.name}

> Surgeon-led med spa in Prosper, TX. ${DOCTOR.name}, a double board-certified trauma surgeon, personally oversees every treatment — injectables, lasers, RF microneedling, IV therapy, medical weight loss, and hormone optimization. Serving Prosper, Celina, Frisco, McKinney, and Aubrey.

## About
- Founder & Medical Director: ${DOCTOR.name} (double board-certified trauma surgeon)
- Address: ${SITE.address.streetAddress}, ${SITE.address.addressLocality}, ${SITE.address.addressRegion} ${SITE.address.postalCode}
- Phone: ${SITE.telephone.display}
- Email: ${SITE.email}
- [About ${DOCTOR.name}](${absoluteUrl("/about")})
- [Contact & directions](${absoluteUrl("/contact")})

## Services
${services}

## The Doctor's Journal (articles)
${articles}

## Notes
- Consultations are physician-led; the consultation fee is credited toward treatment.
- Care is overseen by a double board-certified trauma surgeon.
`;

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
