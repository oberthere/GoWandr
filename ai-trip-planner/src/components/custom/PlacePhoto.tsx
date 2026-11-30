import { useEffect, useState } from 'react';
import { getPhotoUrl, pickBestPhoto, searchPlace } from '@/service/GlobalApi';

interface Props {
  query: string;
  /** Tried if `query` returns no usable photo (e.g. a "skyline"-biased query). */
  fallbackQuery?: string;
  className?: string;
  /** Emoji or text shown while loading or when no photo is found. */
  fallback?: string;
  /** Requested image width; larger for heroes, smaller for thumbnails. */
  maxWidthPx?: number;
  /** Use the detailed lookup so a PlaceRating on the same card shares this request. */
  detailed?: boolean;
}

export function PlacePhoto({ query, fallbackQuery, className, fallback = '📍', maxWidthPx, detailed }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    setUrl(null);
    setFailed(false);
    setLoaded(false);

    // Try the (possibly biased) query first, then the plain fallback, so a
    // "<city> skyline" search that comes back empty still yields a city photo.
    const queries = fallbackQuery && fallbackQuery !== query ? [query, fallbackQuery] : [query];

    (async () => {
      for (const q of queries) {
        try {
          const place = await searchPlace(q, detailed);
          const photoName = pickBestPhoto(place?.photos);
          if (!active) return;
          if (photoName) {
            setUrl(getPhotoUrl(photoName, maxWidthPx));
            return;
          }
        } catch {
          /* try the next query */
        }
      }
      if (active) setFailed(true);
    })();

    return () => {
      active = false;
    };
  }, [query, fallbackQuery, maxWidthPx, detailed]);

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
