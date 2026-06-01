/**
 * Renders a JSON-LD <script> block. Server component (no "use client") so the
 * structured data is in the initial HTML for crawlers.
 *
 * The `<` escape prevents a `</script>` inside string data from breaking out
 * of the tag — the standard safe-injection pattern for inline JSON-LD.
 */
export function JsonLd({ data }: { data: object | object[] }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
