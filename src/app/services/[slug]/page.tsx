import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getServiceBySlug, allServiceSlugs } from "@/lib/services";
import { ServiceDetailPage } from "@/components/ServiceDetailPage";
import { JsonLd } from "@/components/JsonLd";
import {
  SERVICE_SEO,
  buildMetadata,
  medicalProcedureJsonLd,
  faqPageJsonLd,
  breadcrumbJsonLd,
} from "@/lib/seo";

export function generateStaticParams() {
  return allServiceSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = getServiceBySlug(slug);
  if (!data) return {};

  const seo = SERVICE_SEO[slug] ?? {
    title: `${data.h1} | Rejuvenate & Refine`,
    description: (data.subtitle ?? data.whatParagraphs[0]).slice(0, 155),
  };

  return buildMetadata({
    title: seo.title,
    description: seo.description,
    path: `/services/${slug}`,
  });
}

export default async function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = getServiceBySlug(slug);

  if (!data) {
    notFound();
  }

  const breadcrumb = breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Services", path: "/services" },
    { name: data.h1, path: `/services/${slug}` },
  ]);

  return (
    <>
      <JsonLd
        data={[
          medicalProcedureJsonLd(data),
          faqPageJsonLd(data.faqs),
          breadcrumb,
        ]}
      />
      <ServiceDetailPage data={data} />
    </>
  );
}
