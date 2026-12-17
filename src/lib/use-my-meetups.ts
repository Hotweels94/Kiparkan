import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { fetchMyMeetups, isUpcoming, type Meetup } from './meetups';

/** Mes rendez-vous, rechargés à chaque retour sur l'écran, séparés entre à venir et historique. */
export function useMyMeetups() {
  const [meetups, setMeetups] = useState<Meetup[] | null>(null);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setMeetups(await fetchMyMeetups());
      setError(false);
    } catch (e) {
      console.warn(e);
      setError(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const upcoming = (meetups ?? []).filter((m) => isUpcoming(m));
  const past = (meetups ?? []).filter((m) => !isUpcoming(m)).reverse();

  return { loading: meetups === null && !error, error, upcoming, past, refresh, refreshing, reload: load };
}
