import { useEffect, useState } from 'react';
import { searchPlace, type Place } from '@/service/GlobalApi';

interface Props {
  query: string;
  /** Show the top Google review under the stars. */
  showReview?: boolean;
}

/**
 * Google star rating, review count and (optionally) one review for a place.
 * Uses the same cached detailed lookup as <PlacePhoto detailed />.
 * Renders nothing until data arrives or when Google has no rating.
 */
export function PlaceRating({ query, showReview = false }: Props) {
  const [place, setPlace] = useState<Place | undefined>();

  useEffect(() => {
    let active = true;
    setPlace(undefined);
    searchPlace(query, true)
      .then((p) => active && setPlace(p))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [query]);

  if (!place?.rating) return null;

  const filled = Math.round(place.rating);
  // Show the most helpful review: the first one Google returns with text.
  const review = showReview ? place.reviews?.find((r) => r.text?.text) : undefined;

  return (
    <div className="g-rating">
      <div className="g-stars">
        <span aria-hidden="true" className="g-star-row">
          {'★'.repeat(filled)}
          <span className="g-star-empty">{'★'.repeat(5 - filled)}</span>
        </span>
        <span className="g-score">{place.rating.toFixed(1)}</span>
        {place.userRatingCount != null && (
          <span className="g-count">({place.userRatingCount.toLocaleString()} Google reviews)</span>
        )}
        <span className="sr-only">
          Rated {place.rating.toFixed(1)} out of 5 on Google
        </span>
      </div>
      {review && (
        <blockquote className="g-review">
          <p>“{review.text!.text}”</p>
          {review.authorAttribution?.displayName && (
            <cite>— {review.authorAttribution.displayName}, on Google</cite>
          )}
        </blockquote>
      )}
    </div>
  );
}
