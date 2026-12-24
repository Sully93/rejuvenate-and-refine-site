export const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
] as const;

export const CLICK_ID_KEYS = ["gclid", "fbclid"] as const;

export type UtmKey = (typeof UTM_KEYS)[number];
export type ClickIdKey = (typeof CLICK_ID_KEYS)[number];

export type Attribution = Partial<Record<UtmKey | ClickIdKey, string>> & {
  landing_page?: string;
  referrer?: string;
  pageUrl?: string;
  /** @deprecated Use landing_page. Kept so older clients still parse. */
  landingPage?: string;
};

const STORAGE_KEY = "rr-attribution";
const MAX_FIELD_LENGTH = 500;

function clip(value: string) {
  return value.trim().slice(0, MAX_FIELD_LENGTH);
}

function readStored(): Attribution {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Attribution) : {};
  } catch {
    return {};
  }
}

function firstLandingPath() {
  return `${window.location.pathname}${window.location.search}`;
}

/**
 * Capture first-touch ad attribution on landing and persist it in
 * sessionStorage so later client navigations keep the original values.
 */
export function captureAttribution() {
  const stored = readStored();
  if (stored.landing_page || stored.landingPage) return;

  const params = new URLSearchParams(window.location.search);
  const next: Attribution = {
    landing_page: clip(firstLandingPath()),
    referrer: clip(document.referrer || ""),
  };

  for (const key of [...UTM_KEYS, ...CLICK_ID_KEYS]) {
    const value = params.get(key);
    if (value?.trim()) next[key] = clip(value);
  }

  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {}
}

export function getAttribution(): Attribution {
  captureAttribution();
  const stored = readStored();
  return {
    ...stored,
    landing_page: stored.landing_page ?? stored.landingPage,
    pageUrl: window.location.href,
  };
}
