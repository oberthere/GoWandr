import { useMemo, useState } from 'react';
import { Typeahead } from '@astryxdesign/core/Typeahead';
import type { SearchableItem, SearchSource } from '@astryxdesign/core/Typeahead';
import { loadPlacesLibrary } from '@/service/GoogleMaps';
import type { PlaceResult } from '@/types/trip';

interface Props {
  label: string;
  description?: string;
  placeholder?: string;
  onChange: (value: PlaceResult | null) => void;
}

type Suggestion = google.maps.places.AutocompleteSuggestion;
type PlaceItem = SearchableItem;

const DEBOUNCE_MS = 300;
const CITY_TYPES = ['locality', 'administrative_area_level_1', 'administrative_area_level_2'];

/** `types` isn't on the typed PlacePrediction yet, so read it defensively. */
function isCountry(s: Suggestion): boolean {
  const types = (s.placePrediction as unknown as { types?: string[] })?.types;
  return types?.includes('country') ?? false;
}

async function largestCities(country: string): Promise<PlaceItem[]> {
  const { Place } = await loadPlacesLibrary();
  const { places } = await Place.searchByText({
    textQuery: `largest cities in ${country}`,
    fields: ['id', 'displayName', 'types'],
    maxResultCount: 15,
  });
  return places
    .filter((p) => p.types?.some((t) => CITY_TYPES.includes(t)))
    .slice(0, 6)
    .map((p) => ({ id: p.id, label: `${p.displayName ?? ''}, ${country}` }));
}

/** Destination search: cities, regions and countries; a country also lists its major cities. */
export function PlacesAutocomplete({ label, description, placeholder, onChange }: Props) {
  const [value, setValue] = useState<PlaceItem | null>(null);

  const source = useMemo<SearchSource<PlaceItem>>(() => {
    let latest = 0;
    return {
      bootstrap: () => [],
      async search(query, context) {
        const token = ++latest;
        if (!query.trim()) return [];
        // Debounce: each keystroke is a billed Places request.
        await new Promise((r) => setTimeout(r, DEBOUNCE_MS));
        if (token !== latest) return [];
        try {
          const { AutocompleteSuggestion } = await loadPlacesLibrary();
          const { suggestions } = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
            input: query,
            includedPrimaryTypes: ['locality', 'administrative_area_level_1', 'country'],
          });
          const matches = suggestions.map((s) => ({
            id: s.placePrediction.placeId,
            label: s.placePrediction.text.text,
          }));
          const country = suggestions.find(isCountry)?.placePrediction;
          if (!country || token !== latest) return matches;
          context?.update(matches); // show matches now, cities when they arrive
          const cities = await largestCities(country.mainText?.text ?? country.text.text);
          return [...matches, ...cities.filter((c) => !matches.some((m) => m.id === c.id))];
        } catch (err) {
          console.error('[PlacesAutocomplete]', err);
          return [];
        }
      },
    };
  }, []);

  return (
    <Typeahead
      label={label}
      description={description}
      placeholder={placeholder}
      size="lg"
      searchSource={source}
      value={value}
      onChange={(item) => {
        setValue(item);
        onChange(item ? { label: item.label, value: { placeId: item.id } } : null);
      }}
    />
  );
}
