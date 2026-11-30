import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { getTripById } from '@/service/Trips';
import type { TripDoc } from '@/types/itinerary';
import { CurrencyProvider } from './CurrencyContext';
import { InfoSection } from './InfoSection';
import { Hotels } from './Hotels';
import { DailyPlan } from './DailyPlan';

function ViewTrip() {
  const { tripId } = useParams<{ tripId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as { from?: string; trip?: TripDoc } | null;
  // Guest trips arrive in router state and are never saved, so they're gone on refresh.
  const isGuest = tripId === 'guest';
  const [trip, setTrip] = useState<TripDoc | null>(isGuest ? (state?.trip ?? null) : null);
  const [isLoading, setIsLoading] = useState(!isGuest);
  const [needsSignIn, setNeedsSignIn] = useState(false);

  const from = state?.from;
  const backLabel = from === 'trips' ? 'All trips' : 'Back to plan';
  const goBack = () => navigate(from === 'trips' ? '/my-trips' : '/create-trip');

  useEffect(() => {
    const getTripData = async () => {
      if (!tripId || tripId === 'guest') return;
      setIsLoading(true);
      try {
        const data = await getTripById(tripId);
        if (!data) toast.error('Trip not found.');
        setTrip(data);
      } catch (err) {
        // requireAuth throws this for signed-out visitors: say so instead of "not found".
        if (err instanceof Error && err.message === 'Not signed in') {
          setNeedsSignIn(true);
        } else {
          console.error('[getTripData]', err);
          toast.error('Could not load this trip.');
        }
      } finally {
        setIsLoading(false);
      }
    };
    getTripData();
  }, [tripId]);

  if (isLoading) {
    return (
      <div
        role="status"
        className="mx-auto max-w-[min(1600px,92vw)] px-6 py-20 text-center font-mono text-sm text-muted2"
      >
        Loading your trip...
      </div>
    );
  }

  if (!trip) {
    const [title, body] = isGuest
      ? ['This guest trip is gone', "Guest trips aren't saved, so they don't survive a refresh. Sign in to keep your trips."]
      : needsSignIn
        ? ['Sign in to view this trip', 'Saved trips are only visible to the account that planned them.']
        : ['Trip not found', 'This trip may have been removed or the link is incorrect.'];
    return (
      <div className="mx-auto max-w-[min(1600px,92vw)] px-6 py-20 text-center">
        <h1 className="font-display text-2xl font-semibold">{title}</h1>
        <p className="mt-2 leading-relaxed text-muted2">{body}</p>
        <button
          type="button"
          onClick={() => navigate('/create-trip')}
          className="mt-6 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-black"
        >
          Plan a trip
        </button>
      </div>
    );
  }

  return (
    <CurrencyProvider native={trip.tripData.currency}>
      <div className="mx-auto max-w-[min(1600px,92vw)] px-6 pb-24">
        <div className="backbar">
          <button type="button" className="back" onClick={goBack}>
            <span aria-hidden="true">←</span> <span>{backLabel}</span>
          </button>
          <span className="save-pill">
            {isGuest ? (
              'Guest trip, not saved'
            ) : (
              <>
                <span aria-hidden="true">✓</span> Saved to my trips
              </>
            )}
          </span>
        </div>

        <InfoSection trip={trip.tripData} selection={trip.userSelection} />
        <Hotels hotels={trip.tripData.hotelOptions} />
        <DailyPlan days={trip.tripData.days} />
      </div>
    </CurrencyProvider>
  );
}

export default ViewTrip;
