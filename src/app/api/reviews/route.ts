import { NextResponse } from "next/server";
import { getGoogleReviews } from "@/lib/services/google-reviews";

// Rebuild the cached response once a day; matches the upstream Places fetch.
export const revalidate = 86400;

export async function GET() {
  const data = await getGoogleReviews();
  return NextResponse.json(data);
}
