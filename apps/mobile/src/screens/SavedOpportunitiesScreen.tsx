import type { OpportunitySummary } from '@film/contracts';
import { spacing } from '@film/ui';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Button,
  Heading,
  LoadingState,
  OpportunityCard,
  Screen,
  StateMessage,
  Text,
} from '../components';
import { loadOpportunity, type OpportunityDetailLoader } from '../opportunities';
import { SAVED_ON_PHONE_NOTE, useSavedListings, type SavedListingStore } from '../saved';

type Loaded =
  | { status: 'loading' }
  | { status: 'ready'; listings: OpportunitySummary[]; gone: number }
  | { status: 'error' };

/** The saved listings, loaded fresh so deadlines and status are current. */
export function SavedOpportunitiesScreen({
  store,
  load = loadOpportunity,
  onOpen,
  onBrowse,
}: {
  store?: SavedListingStore;
  load?: OpportunityDetailLoader;
  onOpen: (id: string) => void;
  onBrowse: () => void;
}) {
  const { saved, toggle } = useSavedListings(store);
  const [state, setState] = useState<Loaded>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const key = saved.join(',');

  useEffect(() => {
    let current = true;
    const ids = key ? key.split(',') : [];
    void Promise.all(ids.map((id) => load(id))).then((results) => {
      if (!current) return;
      if (results.some((result) => !result.ok && result.reason === 'unavailable')) {
        setState({ status: 'error' });
        return;
      }
      const listings = results.flatMap((result) => (result.ok ? [result.opportunity] : []));
      setState({ status: 'ready', listings, gone: results.length - listings.length });
    });
    return () => {
      current = false;
    };
  }, [key, load, attempt]);

  return (
    <Screen testID="saved-opportunities">
      <Heading level="title">Saved opportunities</Heading>
      <Text variant="small" muted>
        {SAVED_ON_PHONE_NOTE}
      </Text>
      {state.status === 'loading' ? <LoadingState label="Loading saved opportunities" /> : null}
      {state.status === 'error' ? (
        <StateMessage
          tone="error"
          title="We couldn't load your saved opportunities"
          body="Your list is still here. Check your connection and try again."
          action={
            <Button
              label="Try again"
              onPress={() => {
                setState({ status: 'loading' });
                setAttempt((value) => value + 1);
              }}
            />
          }
        />
      ) : null}
      {state.status === 'ready' && state.listings.length === 0 && state.gone === 0 ? (
        <StateMessage
          title="Nothing saved yet"
          body="Open an opportunity and choose “Save for later” to keep it here."
          action={<Button variant="secondary" label="Browse opportunities" onPress={onBrowse} />}
        />
      ) : null}
      {state.status === 'ready' && state.gone > 0 ? (
        <Text variant="small">
          {state.gone === 1
            ? '1 saved listing is no longer available.'
            : `${state.gone} saved listings are no longer available.`}
        </Text>
      ) : null}
      {state.status === 'ready'
        ? state.listings.map((listing) => (
            <View key={listing.id} style={styles.item}>
              <OpportunityCard listing={listing} now={new Date()} onOpen={onOpen} />
              <Button
                variant="secondary"
                label="Remove from saved"
                accessibilityHint={listing.title}
                onPress={() => toggle(listing.id)}
              />
            </View>
          ))
        : null}
    </Screen>
  );
}

const styles = StyleSheet.create({ item: { gap: spacing.sm } });
