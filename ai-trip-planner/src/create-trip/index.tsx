import { Button } from '@astryxdesign/core/Button';
import { Center } from '@astryxdesign/core/Center';
import { Divider } from '@astryxdesign/core/Divider';
import { Grid } from '@astryxdesign/core/Grid';
import { Icon } from '@astryxdesign/core/Icon';
import { HStack, VStack } from '@astryxdesign/core/Layout';
import { Section } from '@astryxdesign/core/Section';
import { SelectableCard } from '@astryxdesign/core/SelectableCard';
import { Heading, Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import {
  ArrowRight,
  BedDouble,
  Gem,
  Heart,
  House,
  User,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { GeneratingOverlay } from '@/components/custom/GeneratingOverlay';
import { PlacesAutocomplete } from '@/components/ui/PlacesAutocomplete';
import { generateItinerary } from '@/service/itinerary';
import { getStoredUser } from '@/service/GoogleAuth';
import { db } from '@/service/firebaseConfig';
import { requireAuth } from '@/service/Trips';
import type { Itinerary, TripDoc } from '@/types/itinerary';
import { doc, setDoc } from 'firebase/firestore';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { MAX_TRIP_DAYS, SELECT_BUDGET_OPTIONS, SELECT_TRAVEL_LIST } from './constants';
import { SignInDialog } from './SignInDialog';
import type { TripFormData } from './types';

function CreateTrip() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<TripFormData>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showSignIn, setShowSignIn] = useState(false);
  const [isGuest, setIsGuest] = useState(false);

  const handleInputChange = <K extends keyof TripFormData>(name: K, value: TripFormData[K]) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const onSaveAiTrip = async (tripData: Itinerary): Promise<string | undefined> => {
    const user = getStoredUser();
    if (!user) return undefined;

    setIsSaving(true);
    try {
      await requireAuth();
      const docId = Date.now().toString();
      await setDoc(doc(db, 'AITrips', docId), {
        userSelection: formData,
        tripData,
        userEmail: user.email,
        id: docId,
      });
      return docId;
    } catch (err) {
      console.error('[onSaveAiTrip]', err);
      toast.error('Could not save your trip.');
      return undefined;
    } finally {
      setIsSaving(false);
    }
  };

  const generateTrip = async () => {
    const { location, noOfDays, budget, traveler } = formData;
    if (!location || !noOfDays || !budget || !traveler) return;

    setIsLoading(true);
    try {
      const itinerary = await generateItinerary({
        location: location.label,
        days: noOfDays,
        budget,
        travelers: traveler,
      });
      setShowSignIn(false);
      // Guests aren't saved: hand the trip straight to the view page.
      if (!getStoredUser()) {
        const trip: TripDoc = { id: 'guest', userEmail: '', userSelection: formData, tripData: itinerary };
        toast.success('Your trip is ready!');
        navigate('/view-trip/guest', { state: { from: 'plan', trip } });
        return;
      }
      const docId = await onSaveAiTrip(itinerary);
      toast.success('Your trip is ready!');
      if (docId) navigate(`/view-trip/${docId}`, { state: { from: 'plan' } });
    } catch (err) {
      console.error('[generateTrip]', err);
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes('429') || message.toLowerCase().includes('quota')) {
        toast.error('Too many requests. Please wait a minute and try again.');
      } else {
        toast.error('Failed to generate trip. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const onGenerateTrip = () => {
    const { location, noOfDays, budget, traveler } = formData;

    if (!location || !noOfDays || !budget || !traveler) {
      toast.error('Please fill in all fields before generating.');
      return;
    }
    if (Number(noOfDays) < 1) {
      toast.error('Trip length must be at least 1 day.');
      return;
    }
    if (Number(noOfDays) > MAX_TRIP_DAYS) {
      toast.error(`Maximum trip length is ${MAX_TRIP_DAYS} days.`);
      return;
    }

    if (!getStoredUser() && !isGuest) {
      setShowSignIn(true);
      return;
    }

    generateTrip();
  };

  const days = formData.noOfDays ?? '';
  const daysError =
    days && Number(days) > MAX_TRIP_DAYS ? `Up to ${MAX_TRIP_DAYS} days for now.` : undefined;

  return (
    <Center axis="horizontal">
      <Section width="100%" maxWidth={960} padding={6} paddingBlock={10} variant="transparent">
        <VStack gap={8}>
          {/* Header */}
          <VStack gap={2}>
            <Text type="label" color="secondary">
              Build a trip
            </Text>
            <Heading level={1} type="display-1">
              Tell us how you like to travel.
            </Heading>
            <Text type="large" color="secondary">
              A few details is all it takes. We'll draft a day-by-day plan with places to stay,
              eat, and explore, costed and timed.
            </Text>
          </VStack>

          {/* Destination + days */}
          <Grid columns={{ minWidth: 260, max: 2, repeat: 'fit' }} gap={4}>
            <PlacesAutocomplete
              label="Where to?"
              description="A city, a region, or a whole country."
              placeholder="Search a destination, try Shenzhen or Lisbon"
              onChange={(v) => handleInputChange('location', v ?? undefined)}
            />
            <TextInput
              label="How many days?"
              description="We'll pace it for you."
              placeholder="e.g. 3"
              size="lg"
              inputMode="numeric"
              value={days}
              onChange={(value) =>
                // Whole numbers only, no leading zeros; empty is allowed so it can be retyped.
                handleInputChange('noOfDays', value.replace(/\D/g, '').replace(/^0+/, ''))
              }
              status={daysError ? { type: 'error', message: daysError } : undefined}
            />
          </Grid>

          <Divider />

          <OptionGroup
            title="What's the budget like?"
            description="Sets the tier for stays, food, and activities."
            options={SELECT_BUDGET_OPTIONS}
            max={3}
            selected={formData.budget}
            onSelect={(title) => handleInputChange('budget', title)}
          />

          <OptionGroup
            title="Who's coming along?"
            description="Shapes the pace and the picks."
            options={SELECT_TRAVEL_LIST}
            max={4}
            selected={formData.traveler}
            onSelect={(title) => handleInputChange('traveler', title)}
          />

          <Divider />

          {/* Generate */}
          <HStack gap={4} vAlign="center" wrap="wrap">
            <Button
              label={isSaving ? 'Saving...' : 'Draft my itinerary'}
              variant="primary"
              size="lg"
              isLoading={isLoading || isSaving}
              onClick={onGenerateTrip}
              endContent={<Icon icon={ArrowRight} />}
            />
            <Text type="supporting" color="secondary">
              ~15 seconds · editable after
            </Text>
          </HStack>
        </VStack>
      </Section>

      <SignInDialog
        open={showSignIn}
        onOpenChange={setShowSignIn}
        onSignedIn={() => generateTrip()}
        onGuest={() => {
          setIsGuest(true);
          generateTrip();
        }}
      />

      <GeneratingOverlay open={isLoading || isSaving} />
    </Center>
  );
}

const OPTION_ICONS: Record<string, LucideIcon> = {
  wallet: Wallet,
  bed: BedDouble,
  star: Gem,
  solo: User,
  couple: Heart,
  home: House,
  friends: Users,
};

/** A titled set of single-choice option cards (budget tier, travel group). */
function OptionGroup({
  title,
  description,
  options,
  max,
  selected,
  onSelect,
}: {
  title: string;
  description: string;
  options: { id: number; title: string; desc: string; icon: string }[];
  max: number;
  selected?: string;
  onSelect: (title: string) => void;
}) {
  return (
    <VStack gap={4}>
      <VStack gap={1}>
        <Heading level={2}>{title}</Heading>
        <Text type="supporting">{description}</Text>
      </VStack>
      <Grid columns={{ minWidth: 180, max }} gap={3}>
        {options.map((option) => (
          <SelectableCard
            key={option.id}
            label={option.title}
            isSelected={selected === option.title}
            onChange={() => onSelect(option.title)}
          >
            <VStack gap={4}>
              <Icon icon={OPTION_ICONS[option.icon] ?? Gem} size="lg" />
              <VStack gap={1}>
                <Heading level={3}>{option.title}</Heading>
                <Text type="supporting">{option.desc}</Text>
              </VStack>
            </VStack>
          </SelectableCard>
        ))}
      </Grid>
    </VStack>
  );
}

export default CreateTrip;
