import axios from 'axios';

const BASE_URL = 'https://places.googleapis.com/v1/places:searchText';

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

export interface PlacePhotoRef {
  name: string;
  widthPx: number;
  heightPx: number;
}

/**
 * Picks the most presentable photo from a place's set. Google returns photos
 * roughly by recency, so the first is often a random user snapshot. We prefer
 * the highest-resolution landscape shot (best for wide heroes and cards),
 * falling back to the first photo when none are landscape.
 */
export function pickBestPhoto(photos?: PlacePhotoRef[]): string | undefined {
  if (!photos?.length) return undefined;
  const landscape = photos.filter((p) => p.widthPx >= p.heightPx * 1.2);
  const pool = landscape.length ? landscape : photos;
  return pool.reduce((best, p) => (p.widthPx > best.widthPx ? p : best)).name;
}

export interface PlaceReview {
  rating?: number;
  text?: { text: string };
  authorAttribution?: { displayName?: string; uri?: string };
}

export interface Place {
  id: string;
  displayName?: { text: string };
  photos?: PlacePhotoRef[];
  rating?: number;
  userRatingCount?: number;
  reviews?: PlaceReview[];
  /** e.g. "PRICE_LEVEL_MODERATE". */
  priceLevel?: string;
  /** Per-person range in local currency; endPrice is absent for open-ended ("€100+"). */
  priceRange?: { startPrice?: PlaceMoney; endPrice?: PlaceMoney };
}

export interface PlaceMoney {
  currencyCode: string;
  units?: string;
}

interface SearchTextResponse {
  places?: Place[];
}

const BASIC_FIELDS = ['places.photos', 'places.displayName', 'places.id'];
// Rating, reviews and prices bill at a higher Places tier, so only trip cards ask for them.
const DETAILED_FIELDS = [
  ...BASIC_FIELDS,
  'places.rating',
  'places.userRatingCount',
  'places.reviews',
  'places.priceLevel',
  'places.priceRange',
];

// A card's photo and its rating share one request; repeat queries reuse it.
const cache = new Map<string, Promise<Place | undefined>>();

/**
 * Text Search against the Places API (New). Resolves to the top match, or
 * undefined when nothing matches. `detailed` adds rating and reviews.
 */
export function searchPlace(textQuery: string, detailed = false): Promise<Place | undefined> {
  const key = `${detailed ? 'd' : 'b'}|${textQuery}`;
  let result = cache.get(key);
  if (!result) {
    result = axios
      .post<SearchTextResponse>(
        BASE_URL,
        { textQuery },
        {
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': API_KEY,
            'X-Goog-FieldMask': (detailed ? DETAILED_FIELDS : BASIC_FIELDS).join(','),
          },
        },
      )
      .then((res) => res.data.places?.[0]);
    // Don't cache failures, so a later render can retry.
    result.catch(() => cache.delete(key));
    cache.set(key, result);
  }
  return result;
}

/**
 * Builds a displayable image URL from a Places photo reference name
 * (e.g. "places/ABC/photos/XYZ").
 */
// 800px stays sharp on retina for card-sized slots at about half the bytes of 1200px.
export function getPhotoUrl(photoName: string, maxWidthPx = 800): string {
  return `https://places.googleapis.com/v1/${photoName}/media?maxWidthPx=${maxWidthPx}&key=${API_KEY}`;
}
