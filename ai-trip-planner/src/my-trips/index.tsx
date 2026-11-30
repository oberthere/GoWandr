import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import { AspectRatio } from '@astryxdesign/core/AspectRatio';
import { Button } from '@astryxdesign/core/Button';
import { Center } from '@astryxdesign/core/Center';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { DropdownMenu } from '@astryxdesign/core/DropdownMenu';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Grid } from '@astryxdesign/core/Grid';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Section } from '@astryxdesign/core/Section';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { HStack, StackItem, VStack } from '@astryxdesign/core/Stack';
import { Heading, Text } from '@astryxdesign/core/Text';
import { ToggleButton, ToggleButtonGroup } from '@astryxdesign/core/ToggleButton';
import { Token } from '@astryxdesign/core/Token';
import { Map, Plus } from 'lucide-react';
import { PlacePhoto } from '@/components/custom/PlacePhoto';
import { SELECT_BUDGET_OPTIONS } from '@/create-trip/constants';
import { useAuthUser } from '@/service/GoogleAuth';
import { deleteTrip, getUserTrips } from '@/service/Trips';
import type { TripDoc } from '@/types/itinerary';

const SORTS = {
  new: 'Newest first',
  old: 'Oldest first',
  name: 'Destination A–Z',
} as const;
type SortKey = keyof typeof SORTS;

const ALL = 'All budgets';

function TripCard({ trip, onDelete }: { trip: TripDoc; onDelete: (trip: TripDoc) => void }) {
  const navigate = useNavigate();
  const destination = trip.tripData?.destination ?? trip.userSelection?.location?.label ?? 'Trip';
  const city = destination.split(',')[0];
  const country = destination.includes(',') ? destination.split(',').pop()?.trim() : undefined;
  const days = trip.tripData?.days?.length ?? (Number(trip.userSelection?.noOfDays) || 0);
  const meta = [
    days ? `${days} ${days === 1 ? 'day' : 'days'}` : undefined,
    trip.userSelection?.budget,
    trip.userSelection?.traveler,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <ClickableCard
      label={`Open ${city} trip`}
      padding={0}
      onClick={() => navigate(`/view-trip/${trip.id}`, { state: { from: 'trips' } })}
    >
      <AspectRatio ratio={4 / 3} fit="cover">
        {/* The destination itself, not "<city> skyline": that matched businesses named Skyline. */}
        <PlacePhoto
          query={destination}
          fallback="🌆"
          className="h-full w-full object-cover"
        />
      </AspectRatio>
      <VStack gap={2} padding={4}>
        <HStack gap={2} vAlign="center">
          <StackItem size="fill">
            <Heading level={2} maxLines={1}>
              {city}
            </Heading>
          </StackItem>
          <DropdownMenu
            hasChevron={false}
            alignment="end"
            renderTrigger={(props) => (
              <IconButton
                {...props}
                label={`Options for ${city} trip`}
                variant="ghost"
                size="sm"
                icon={<Icon icon="moreHorizontal" />}
              />
            )}
            items={[{ label: 'Delete trip', variant: 'destructive', onClick: () => onDelete(trip) }]}
          />
        </HStack>
        {meta && <Text type="supporting">{meta}</Text>}
        {country && (
          <HStack>
            <Token label={country} size="sm" />
          </HStack>
        )}
      </VStack>
    </ClickableCard>
  );
}

function MyTrips() {
  const user = useAuthUser();
  const navigate = useNavigate();
  const [trips, setTrips] = useState<TripDoc[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sortBy, setSortBy] = useState<SortKey>('new');
  const [filterBudget, setFilterBudget] = useState(ALL);
  const [pendingDelete, setPendingDelete] = useState<TripDoc | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!user) {
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      try {
        setTrips(await getUserTrips(user.email));
      } catch (err) {
        console.error('[getUserTrips]', err);
        toast.error('Could not load your trips.');
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [user]);

  const handleDelete = async (id: string) => {
    const prev = trips;
    setTrips((t) => t.filter((x) => x.id !== id)); // optimistic
    try {
      await deleteTrip(id);
      toast.success('Trip deleted.');
    } catch (err) {
      console.error('[deleteTrip]', err);
      setTrips(prev); // roll back
      toast.error('Could not delete the trip.');
    }
  };

  const visible = useMemo(() => {
    let list = trips;
    if (filterBudget !== ALL) {
      list = list.filter((t) => t.userSelection?.budget === filterBudget);
    }
    const sorted = [...list];
    if (sortBy === 'new') sorted.sort((a, b) => Number(b.id) - Number(a.id));
    else if (sortBy === 'old') sorted.sort((a, b) => Number(a.id) - Number(b.id));
    else
      sorted.sort((a, b) =>
        (a.tripData?.destination ?? '').localeCompare(b.tripData?.destination ?? ''),
      );
    return sorted;
  }, [trips, sortBy, filterBudget]);

  const planButton = (label: string) => (
    <Button label={label} variant="primary" onClick={() => navigate('/create-trip')} />
  );

  const summary = isLoading
    ? 'Loading your trips...'
    : `${trips.length} ${trips.length === 1 ? 'itinerary' : 'itineraries'}, ready when you are.`;

  return (
    <Center axis="horizontal">
      <Section width="100%" maxWidth={1280} padding={6} paddingBlock={10} variant="transparent">
        <VStack gap={6}>
          <VStack gap={2}>
            <Text type="label" color="secondary">
              Saved
            </Text>
            <Heading level={1} type="display-1">
              My trips
            </Heading>
            {user && trips.length > 0 && (
              <Text type="large" color="secondary">
                {summary}
              </Text>
            )}
          </VStack>

          {!user ? (
            <EmptyState
              icon={<Icon icon={Map} size="lg" />}
              title="Sign in to see your trips"
              description="Trips you plan while signed in are saved here. Guests can still plan a trip, it just isn't saved."
              actions={planButton('Plan a trip')}
              headingLevel={2}
            />
          ) : isLoading ? (
            <Grid columns={{ minWidth: 280, max: 4 }} gap={4}>
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} height={300} index={i} />
              ))}
            </Grid>
          ) : trips.length === 0 ? (
            <EmptyState
              icon={<Icon icon={Map} size="lg" />}
              title="No trips yet"
              description="Plan your first trip and it will show up here."
              actions={planButton('Plan your first trip')}
              headingLevel={2}
            />
          ) : (
            <VStack gap={6}>
              <HStack gap={3} vAlign="center" wrap="wrap">
                <StackItem size="fill">
                  <ToggleButtonGroup
                    label="Filter by budget"
                    value={filterBudget}
                    onChange={(v) => setFilterBudget(typeof v === 'string' ? v : ALL)}
                  >
                    {[ALL, ...SELECT_BUDGET_OPTIONS.map((b) => b.title)].map((b) => (
                      <ToggleButton key={b} label={b} value={b} />
                    ))}
                  </ToggleButtonGroup>
                </StackItem>
                <DropdownMenu
                  button={{ label: SORTS[sortBy] }}
                  alignment="end"
                  items={(Object.keys(SORTS) as SortKey[]).map((key) => ({
                    label: SORTS[key],
                    onClick: () => setSortBy(key),
                  }))}
                />
              </HStack>

              {visible.length === 0 ? (
                <EmptyState
                  isCompact
                  title="No trips match this filter"
                  actions={<Button label="Show all trips" onClick={() => setFilterBudget(ALL)} />}
                  headingLevel={2}
                />
              ) : (
                <Grid columns={{ minWidth: 280, max: 4 }} gap={4}>
                  {visible.map((trip) => (
                    <TripCard key={trip.id} trip={trip} onDelete={setPendingDelete} />
                  ))}
                  <ClickableCard label="Plan a new trip" onClick={() => navigate('/create-trip')}>
                    <Center minHeight={260}>
                      <VStack gap={2} hAlign="center">
                        <Icon icon={Plus} size="lg" />
                        <Text weight="semibold">Plan a new trip</Text>
                      </VStack>
                    </Center>
                  </ClickableCard>
                </Grid>
              )}
            </VStack>
          )}
        </VStack>
      </Section>

      <AlertDialog
        isOpen={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title="Delete this trip?"
        description="It will be removed from My trips. This can't be undone."
        actionLabel="Delete trip"
        onAction={() => {
          if (pendingDelete) handleDelete(pendingDelete.id);
          setPendingDelete(null);
        }}
      />
    </Center>
  );
}

export default MyTrips;
