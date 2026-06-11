"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import type {
  GoogleReview,
  GoogleReviewsData,
} from "@/lib/services/google-reviews";

/**
 * Public Google Maps listing (by Place ID) for "Read all reviews on Google"
 * and the per-card deep link, so a truncated review can be continued there.
 */
const GOOGLE_PROFILE_URL =
  "https://www.google.com/maps/place/?q=place_id:ChIJK45-V8M_TIYRcz9mn0oCZIU";

function Stars({ rating, label }: { rating: number; label?: string }) {
  const filled = Math.round(rating);
  return (
    <span
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={label ?? `${rating} out of 5 stars`}
    >
      {Array.from({ length: 5 }).map((_, i) => (
        <svg
          key={i}
          viewBox="0 0 20 20"
          className={`size-4 ${i < filled ? "fill-brass" : "fill-border-strong"}`}
          aria-hidden="true"
        >
          <path d="M10 1.5l2.6 5.27 5.82.85-4.21 4.1.99 5.8L10 14.77l-5.2 2.73.99-5.8L1.58 7.62l5.82-.85L10 1.5z" />
        </svg>
      ))}
    </span>
  );
}

function GoogleGlyph({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M45.12 24.5c0-1.56-.14-3.06-.4-4.5H24v8.51h11.84c-.51 2.75-2.06 5.08-4.39 6.64v5.52h7.11c4.16-3.83 6.56-9.47 6.56-16.17z"
      />
      <path
        fill="#34A853"
        d="M24 46c5.94 0 10.92-1.97 14.56-5.33l-7.11-5.52c-1.97 1.32-4.49 2.1-7.45 2.1-5.73 0-10.58-3.87-12.31-9.07H4.34v5.7C7.96 41.07 15.4 46 24 46z"
      />
      <path
        fill="#FBBC05"
        d="M11.69 28.18c-.44-1.32-.69-2.73-.69-4.18s.25-2.86.69-4.18v-5.7H4.34A21.99 21.99 0 0 0 2 24c0 3.55.85 6.91 2.34 9.88l7.35-5.7z"
      />
      <path
        fill="#EA4335"
        d="M24 10.75c3.23 0 6.13 1.11 8.41 3.29l6.31-6.31C34.91 4.18 29.93 2 24 2 15.4 2 7.96 6.93 4.34 14.12l7.35 5.7c1.73-5.2 6.58-9.07 12.31-9.07z"
      />
    </svg>
  );
}

function Avatar({ review }: { review: GoogleReview }) {
  const initial = review.author.trim().charAt(0).toUpperCase() || "G";
  if (review.avatarUri) {
    return (
      <Image
        src={review.avatarUri}
        alt=""
        width={40}
        height={40}
        className="size-10 rounded-full object-cover"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex size-10 items-center justify-center rounded-full bg-brass/15 font-serif text-lg text-brass-label"
    >
      {initial}
    </span>
  );
}

function ReviewCard({ review }: { review: GoogleReview }) {
  return (
    <a
      href={GOOGLE_PROFILE_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Read ${review.author}'s review on Google`}
      className="group/card block shrink-0"
    >
      <figure className="flex h-[19rem] w-[19rem] flex-col rounded-xl border border-border bg-cream p-6 shadow-brass-sm transition-colors group-hover/card:border-brass md:w-[22rem]">
        <div className="mb-4 flex items-center gap-3">
          <Avatar review={review} />
          <div className="min-w-0">
            <figcaption className="truncate font-sans text-sm font-medium text-warm-dark">
              {review.author}
            </figcaption>
            <p className="font-sans text-xs text-warm-dark/55">
              {review.relativeTime}
            </p>
          </div>
          <GoogleGlyph className="ml-auto size-5 shrink-0" />
        </div>
        <Stars rating={review.rating} />
        {/* Fixed card height + line-clamp keeps every card identical regardless
            of quote length; longer reviews truncate with an ellipsis, and the
            card links to Google so the full review can be read there. */}
        <blockquote className="mt-3 line-clamp-6 font-sans text-sm leading-relaxed text-warm-dark/80">
          {review.text}
        </blockquote>
      </figure>
    </a>
  );
}

export function GoogleReviews() {
  const [data, setData] = useState<GoogleReviewsData | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/reviews")
      .then((res) => (res.ok ? res.json() : null))
      .then((json: GoogleReviewsData | null) => {
        if (active) setData(json);
      })
      .catch(() => {
        /* leave data null → section stays hidden */
      });
    return () => {
      active = false;
    };
  }, []);

  if (!data || data.reviews.length === 0) return null;

  // Two copies form the seamless loop; the duplicate is hidden from a11y tools.
  const loop = [...data.reviews, ...data.reviews];

  return (
    <section className="bg-linen" aria-label="Google reviews">
      <div className="mx-auto max-w-[75rem] px-6 py-16 md:py-20">
        {/* Rating summary header */}
        <div className="flex flex-col items-center text-center">
          <GoogleGlyph className="size-8" />
          <div className="mt-4 flex items-baseline gap-3">
            <span className="font-serif text-5xl font-normal leading-none text-warm-dark">
              {data.rating.toFixed(1)}
            </span>
            <Stars
              rating={data.rating}
              label={`${data.rating.toFixed(1)} out of 5 stars`}
            />
          </div>
          <p className="mt-3 font-sans text-body text-warm-dark/70">
            Based on{" "}
            <span className="font-medium text-warm-dark">
              {data.userRatingCount.toLocaleString()}
            </span>{" "}
            Google reviews
          </p>
          <a
            href={GOOGLE_PROFILE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-2 rounded-full border border-warm-dark/25 bg-cream/70 px-6 py-3 font-sans text-sm font-medium uppercase tracking-wider text-warm-dark transition-colors hover:bg-warm-dark/5"
          >
            Read all reviews on Google &rarr;
          </a>
        </div>
      </div>

      {/* Marquee strip — full bleed, masked edges */}
      <div
        className="reviews-marquee-viewport relative pb-16 md:pb-20 [mask-image:linear-gradient(to_right,transparent,black_5rem,black_calc(100%-5rem),transparent)]"
      >
        <div
          className="reviews-marquee gap-5 px-2.5"
          // Scale duration with card count so scroll speed stays readable
          // regardless of how many reviews there are (~6s per card).
          style={{ animationDuration: `${data.reviews.length * 6}s` }}
        >
          {loop.map((review, i) => {
            // The second copy exists only for the seamless loop — keep it out
            // of the a11y tree AND keyboard tab order (cards are links).
            const isClone = i >= data.reviews.length;
            return (
              <div key={`${review.id}-${i}`} {...(isClone ? { inert: true } : {})}>
                <ReviewCard review={review} />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
