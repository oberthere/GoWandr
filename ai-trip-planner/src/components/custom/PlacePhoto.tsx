import { useEffect, useState } from 'react';
import { getPhotoUrl, pickBestPhoto, searchPlace } from '@/service/GlobalApi';

interface Props {
  query: string;
  className?: string;
  /** Emoji or text shown when no photo is found. */
  fallback?: string;
  /** Requested image width; larger for heroes, smaller for thumbnails. */
  maxWidthPx?: number;
  /** Use the detailed lookup so a PlaceRating on the same card shares this request. */
  detailed?: boolean;
}

export function PlacePhoto({ query, className, fallback = '📍', maxWidthPx, detailed }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    setUrl(null);
    setFailed(false);
    setLoaded(false);

    searchPlace(query, detailed)
      .then((place) => {
        const photoName = pickBestPhoto(place?.photos);
        if (!active) return;
        if (photoName) setUrl(getPhotoUrl(photoName, maxWidthPx));
        else setFailed(true);
      })
      .catch(() => active && setFailed(true));

    return () => {
      active = false;
    };
  }, [query, maxWidthPx, detailed]);

  if (url && !failed) {
    // Fades in over the container's own background instead of popping in.
    return (
      <img
        src={url}
        alt={query}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`transition-opacity duration-200 ease-out ${loaded ? 'opacity-100' : 'opacity-0'} ${className ?? ''}`}
      />
    );
  }

  // Still searching: an empty block, so the container's background shows (no emoji flash).
  if (!failed) return <div aria-hidden="true" className={className} />;

  return (
    <div
      className={`flex items-center justify-center bg-linear-to-br from-sky-400/20 to-indigo-500/20 text-3xl ${className ?? ''}`}
    >
      {fallback}
    </div>
  );
}
