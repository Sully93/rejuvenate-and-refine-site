function readHttpsUrl(value: string | undefined) {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return "";
  try {
    const url = new URL(trimmed);
    return url.protocol === "https:" ? url.toString() : "";
  } catch {
    return "";
  }
}

/**
 * Footer slot for the official LegitScript seal. Renders only when both
 * the verification URL and the official seal image URL are configured.
 * Never fabricates a seal, ID, or verification link.
 */
export function LegitScriptBadge() {
  const sealUrl = readHttpsUrl(process.env.NEXT_PUBLIC_LEGITSCRIPT_SEAL_URL);
  const badgeImgUrl = readHttpsUrl(
    process.env.NEXT_PUBLIC_LEGITSCRIPT_BADGE_IMG_URL,
  );
  if (!sealUrl || !badgeImgUrl) return null;

  return (
    <a
      href={sealUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center"
      aria-label="Verify LegitScript certification"
    >
      {/* Official seal URL is supplied at deploy time and is not known in advance. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={badgeImgUrl}
        alt="LegitScript certified"
        width={73}
        height={79}
        className="h-16 w-auto max-w-[5.5rem] object-contain sm:h-[4.5rem]"
      />
    </a>
  );
}
