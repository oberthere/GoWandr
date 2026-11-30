import type { BudgetOption, TravelerOption } from './types';

export const SELECT_BUDGET_OPTIONS: BudgetOption[] = [
  {
    id: 1,
    title: 'Shoestring',
    desc: 'Cheapest: free sights, street food, transit.',
    icon: 'wallet',
    prompt:
      'prioritize free/low-cost attractions, street food, public transit, budget eats. Keep daily spend low.',
  },
  {
    id: 2,
    title: 'Comfortable',
    desc: 'Mid-range: balanced picks, the odd splurge.',
    icon: 'bed',
    prompt:
      'mix of paid attractions and free sights, mid-range sit-down restaurants, occasional taxi/rideshare.',
  },
  {
    id: 3,
    title: 'No limits',
    desc: 'Premium: the best of everything, price aside.',
    icon: 'star',
    prompt:
      'premium experiences, fine dining, private tours, no cost constraints. Recommend the best regardless of price.',
  },
];

export const SELECT_TRAVEL_LIST: TravelerOption[] = [
  {
    id: 1,
    title: 'Solo',
    desc: 'Just me, exploring.',
    icon: 'solo',
    people: '1 Person',
    prompt: 'flexible solo-friendly spots, social/walkable areas, solo-dining-friendly restaurants.',
  },
  {
    id: 2,
    title: 'A couple',
    desc: 'Two, in tandem.',
    icon: 'couple',
    people: '2 People',
    prompt: 'romantic/scenic spots, intimate restaurants, sunset views, couple-oriented activities.',
  },
  {
    id: 3,
    title: 'Family',
    desc: 'Kids in tow.',
    icon: 'home',
    people: '3 to 5 People',
    prompt: 'kid-friendly attractions, relaxed pacing, family restaurants, accessible venues.',
  },
  {
    id: 4,
    title: 'Friends',
    desc: 'A crew of adventurers.',
    icon: 'friends',
    people: '5 to 10 People',
    prompt: 'group activities, nightlife, lively dining, fun/adventurous experiences.',
  },
];

export const MAX_TRIP_DAYS = 5;

export const TRIP_PROMPT = `You are an expert travel planner. Generate a detailed, day-by-day trip itinerary based on the preferences below.

TRIP PREFERENCES
- Destination: {location}
- Trip length: {days} days
- Start date: {startDate}
- Budget level: {budget}
- Traveling as: {travelers}

BUDGET GUIDANCE
{budgetGuidance}

TRAVELER GUIDANCE
{travelerGuidance}

PLANNING RULES
1. Plan 3-5 activities per day plus breakfast, lunch and dinner, at a relaxed but full pace.
2. Keep each day in ONE area or neighborhood, ordered as an efficient walking/transit route from morning to night. Different days cover different areas, so the trip never backtracks.
3. Schedule every stop at a time it is actually open (e.g. markets in the morning, viewpoints at sunset, no museums after closing).
   TIMING: the day is continuous. Each stop's "suggestedTime" = the previous stop's start + its "durationMinutes" + 10-30 minutes of travel. Never leave more than 30 unplanned minutes between stops. If there is a stretch before dinner, fill it with a nearby activity, cafe, bar or viewpoint, or lengthen the previous stop's duration so the times line up.
4. Match every pick to the budget and traveler type above.

PLACE QUALITY (important: each place is looked up on Google Maps and shown with its photos and reviews)
5. Only recommend real, currently operating, well-established places that have a Google Maps listing with many reviews and photos. Strongly prefer places rated 4.2+ with hundreds of reviews.
6. Avoid places that are new, closed, seasonal-only, unlisted, or too obscure to have photos. Never invent a place or use a generic name like "a local cafe".
7. Mix famous highlights with well-loved local favorites; don't make every stop a tourist trap.

COSTS
8. Give realistic estimates in the destination's local currency, for the whole group (not per person). Use 0 for free stops. Each day's "dailyEstimatedCost" is the sum of its items; "estimatedTotalCost" is the sum of all days (hotels excluded).

STYLE
9. Keep text short and specific: descriptions are one sentence of at most 20 words, saying what to do or order there and why it suits this traveler.

OUTPUT FORMAT
Return ONLY valid JSON — no markdown, no code fences, no commentary before or after. Use exactly this schema:

{
  "destination": "string",
  "currency": "ISO currency code, e.g. USD",
  "estimatedTotalCost": number,
  "tripSummary": "one sentence overview",
  "hotelOptions": [
    {
      "hotelName": "real, specific hotel name in the destination",
      "hotelAddress": "full street address",
      "pricePerNight": "approximate nightly price with currency, e.g. '$180/night'",
      "description": "one short sentence on why it fits the budget and traveler type"
    }
  ],
  "days": [
    {
      "day": 1,
      "date": "YYYY-MM-DD",
      "theme": "short neighborhood/area name or theme",
      "dailyEstimatedCost": number,
      "items": [
        {
          "order": 1,
          "type": "activity | breakfast | lunch | dinner | cafe | landmark",
          "name": "specific place name",
          "placesQuery": "exact searchable string for Google Places Text Search, e.g. 'Senso-ji Temple, Asakusa, Tokyo'",
          "suggestedTime": "e.g. 9:00 AM",
          "durationMinutes": number,
          "estimatedCost": number,
          "description": "one sentence, at most 20 words"
        }
      ]
    }
  ]
}

Provide 3-4 "hotelOptions" matched to the budget level, each a well-reviewed hotel with a Google Maps listing, located near the areas the days cover. The "placesQuery" must return exactly one result in Google Places: use the place's official name plus neighborhood and city, e.g. "Senso-ji Temple, Asakusa, Tokyo".`;

export function buildPrompt(prefs: {
  location: string;
  days: string;
  budget: string;
  travelers: string;
  startDate?: string;
}): string {
  // Built from the option lists so the guidance always matches what the form
  // offers: renaming a title updates both the value and its guidance at once.
  const budgetGuidance = SELECT_BUDGET_OPTIONS.map((o) => `- "${o.title}": ${o.prompt}`).join('\n');
  const travelerGuidance = SELECT_TRAVEL_LIST.map((o) => `- "${o.title}": ${o.prompt}`).join('\n');

  return TRIP_PROMPT
    .replaceAll('{location}',         prefs.location)
    .replaceAll('{days}',            prefs.days)
    .replaceAll('{startDate}',       prefs.startDate ?? 'flexible')
    .replaceAll('{budget}',          prefs.budget)
    .replaceAll('{travelers}',       prefs.travelers)
    .replaceAll('{budgetGuidance}',   budgetGuidance)
    .replaceAll('{travelerGuidance}', travelerGuidance);
}
