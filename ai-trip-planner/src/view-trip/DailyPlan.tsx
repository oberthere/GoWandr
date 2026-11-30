import { useEffect, useState } from 'react';
import { PlacePhoto } from '@/components/custom/PlacePhoto';
import { PlaceRating } from '@/components/custom/PlaceRating';
import { searchPlace, type Place } from '@/service/GlobalApi';
import type { ItineraryDay, ItineraryItem } from '@/types/itinerary';
import { useCurrency } from './CurrencyContext';
import { priceRangeLabel } from './format';

interface Props {
  days: ItineraryDay[];
}

const PRICE_LEVELS: Record<string, [symbol: string, words: string]> = {
  PRICE_LEVEL_INEXPENSIVE: ['$', 'Inexpensive'],
  PRICE_LEVEL_MODERATE: ['$$', 'Moderately priced'],
  PRICE_LEVEL_EXPENSIVE: ['$$$', 'Expensive'],
  PRICE_LEVEL_VERY_EXPENSIVE: ['$$$$', 'Very expensive'],
};

/**
 * Google's real per-person range when it has one (restaurants, cafes, bars),
 * then its $–$$$$ level, then the AI's estimate, clearly marked as one.
 */
function StopCost({ query, estimate }: { query: string; estimate: number }) {
  const cur = useCurrency();
  const [place, setPlace] = useState<Place | undefined>();

  useEffect(() => {
    let active = true;
    searchPlace(query, true)
      .then((p) => active && setPlace(p))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [query]);

  const range = priceRangeLabel(place?.priceRange, cur.native, cur.format);
  if (range) {
    return (
      <span className="fact cost" title="Typical spend per person, from Google">
        {range}
      </span>
    );
  }
  const level = place?.priceLevel ? PRICE_LEVELS[place.priceLevel] : undefined;
  if (level) {
    return (
      <span className="fact cost">
        <span aria-hidden="true">{level[0]}</span>
        <span className="sr-only">{level[1]} on Google</span>
      </span>
    );
  }
  if (!estimate) return <span className="fact cost">FREE</span>;
  return (
    <span className="fact cost" title="AI estimate for your whole group">
      ~{cur.format(estimate)} group est.
    </span>
  );
}

function StopCard({ item }: { item: ItineraryItem }) {
  const placeQuery = item.placesQuery || item.name;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(placeQuery)}`;

  return (
    <div className="stop">
      {item.suggestedTime && <span className="time">{item.suggestedTime}</span>}
      <span className="dot" />
      <a className="stop-card" href={mapsUrl} target="_blank" rel="noreferrer">
        <div className="ph">
          <PlacePhoto query={placeQuery} fallback="📍" detailed />
        </div>
        <div className="c">
          <span className="kicker">{item.type}</span>
          <h4>{item.name}</h4>
          <PlaceRating query={placeQuery} showReview />
          <p>{item.description}</p>
          <div className="facts">
            {item.durationMinutes > 0 && (
              <span className="fact">
                <span aria-hidden="true">⏱</span> {item.durationMinutes} min
              </span>
            )}
            <StopCost query={placeQuery} estimate={item.estimatedCost} />
          </div>
        </div>
        <span className="sr-only"> (opens in new tab)</span>
      </a>
    </div>
  );
}

export function DailyPlan({ days }: Props) {
  const cur = useCurrency();
  if (!days?.length) return null;

  return (
    <div className="section">
      <div className="sec-head">
        <h2>The day, hour by hour</h2>
      </div>

      {days.map((day) => {
        const stops = day.items?.length ?? 0;
        return (
          <div key={day.day}>
            <div className="day-label">
              <span className="d">Day {String(day.day).padStart(2, '0')}</span>
              <h3>{day.theme}</h3>
              <span className="sum">
                ~{cur.format(day.dailyEstimatedCost)} · {stops} stops
              </span>
            </div>
            <div className="timeline">
              {day.items
                ?.slice()
                .sort((a, b) => a.order - b.order)
                .map((item, i) => (
                  <StopCard key={i} item={item} />
                ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
