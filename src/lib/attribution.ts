export const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
] as const;

export type UtmKey = (typeof UTM_KEYS)[number];

export type Attribution = Partial<Record<UtmKey, string>> & {
  landingPage?: string;
  pageUrl?: string;
};

const STORAGE_KEY = "rr-attribution";

function readStored(): Attribution {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Attribution) : {};
  } catch {
    return {};
  }
}

export function captureAttribution() {
  const params = new URLSearchParams(window.location.search);
  const utms: Attribution = {};
  for (const key of UTM_KEYS) {
    const value = params.get(key)?.trim();
    if (value) utms[key] = value;
  }

  const stored = readStored();
  const hasNewUtms = Object.keys(utms).length > 0;
  if (!hasNewUtms && stored.landingPage) return;

  const next: Attribution = { ...utms, landingPage: window.location.href };

  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {}
}

export function getAttribution(): Attribution {
  return { ...readStored(), pageUrl: window.location.href };
}
