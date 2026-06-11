import snapshot from "./reviews-snapshot.json";

/**
 * Normalized Google review used by the UI. Shared by the live Places API path
 * and the committed snapshot fallback so rendering is identical either way.
 */
export interface GoogleReview {
  id: string;
  author: string;
  rating: number;
  text: string;
  relativeTime: string;
  /** Link to the author's Google profile (may be empty). */
  profileUrl: string;
  /** Author avatar image URL (may be empty → UI renders a monogram). */
  avatarUri: string;
}

export interface GoogleReviewsData {
  rating: number;
  userRatingCount: number;
  reviews: GoogleReview[];
  /** True when these came from the committed snapshot, not a live fetch. */
  fromSnapshot: boolean;
}

/** Only 4★+ reviews reach the homepage. */
const MIN_RATING = 4;

/** Shape of the committed snapshot JSON (sans the leading `_note`). */
type Snapshot = {
  rating: number;
  userRatingCount: number;
  reviews: GoogleReview[];
};

function snapshotData(): GoogleReviewsData {
  const s = snapshot as unknown as Snapshot;
  return {
    rating: s.rating,
    userRatingCount: s.userRatingCount,
    reviews: s.reviews.filter(
      (r) => r.rating >= MIN_RATING && r.text.trim().length > 0,
    ),
    fromSnapshot: true,
  };
}

/** Minimal shape of a Places API (New) v1 review object we consume. */
interface PlacesV1Review {
  name?: string;
  rating?: number;
  text?: { text?: string };
  originalText?: { text?: string };
  relativePublishTimeDescription?: string;
  authorAttribution?: {
    displayName?: string;
    uri?: string;
    photoUri?: string;
  };
}

interface PlacesV1Response {
  rating?: number;
  userRatingCount?: number;
  reviews?: PlacesV1Review[];
}

function normalize(res: PlacesV1Response): GoogleReviewsData {
  const reviews: GoogleReview[] = (res.reviews ?? [])
    .map((r, i) => ({
      id: r.name ?? `live-${i}`,
      author: r.authorAttribution?.displayName ?? "Google user",
      rating: r.rating ?? 0,
      text: r.text?.text ?? r.originalText?.text ?? "",
      relativeTime: r.relativePublishTimeDescription ?? "",
      profileUrl: r.authorAttribution?.uri ?? "",
      avatarUri: r.authorAttribution?.photoUri ?? "",
    }))
    .filter((r) => r.rating >= MIN_RATING && r.text.length > 0);

  return {
    rating: res.rating ?? 0,
    userRatingCount: res.userRatingCount ?? 0,
    reviews,
    fromSnapshot: false,
  };
}

/**
 * Fetch the clinic's Google reviews.
 *
 * Freshness comes from Next's data cache (`revalidate: 86400`): real visitors
 * are served from cache, and the data rebuilds once a day in the background.
 *
 * Falls back to the committed snapshot when no API key/Place ID is configured
 * (e.g. local dev), when the request errors, or when the response yields no
 * usable 4★+ reviews — so the section never empties out.
 */
export async function getGoogleReviews(): Promise<GoogleReviewsData> {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  const placeId = process.env.GOOGLE_PLACE_ID;

  if (!key || !placeId) return snapshotData();

  try {
    const res = await fetch(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
      {
        headers: {
          "X-Goog-Api-Key": key,
          "X-Goog-FieldMask": "rating,userRatingCount,reviews",
        },
        next: { revalidate: 86400 },
      },
    );

    if (!res.ok) return snapshotData();

    const data = normalize((await res.json()) as PlacesV1Response);
    // If the live call returned nothing usable, keep showing the snapshot.
    return data.reviews.length > 0 ? data : snapshotData();
  } catch {
    return snapshotData();
  }
}
