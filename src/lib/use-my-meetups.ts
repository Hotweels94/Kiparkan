import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useAuth } from './auth';
import { fetchMyMeetups, isUpcoming, type Meetup } from './meetups';

const cacheKey = (userId: string) => `kiparkan:meetups:${userId}`;

/** Garde la dernière liste sur le téléphone, pour l'afficher hors ligne (V2-E31). */
async function saveCache(userId: string, meetups: Meetup[]) {
  await AsyncStorage.setItem(cacheKey(userId), JSON.stringify(meetups)).catch(() => undefined);
}

async function readCache(userId: string): Promise<Meetup[] | null> {
  const raw = await AsyncStorage.getItem(cacheKey(userId)).catch(() => null);
  if (!raw) return null;
  try {
    return (JSON.parse(raw) as (Omit<Meetup, 'arriveAt'> & { arriveAt: string })[]).map((m) => ({
      ...m,
      arriveAt: new Date(m.arriveAt),
    }));
  } catch {
    return null;
  }
}

/** Mes rendez-vous, rechargés à chaque retour sur l'écran, séparés entre à venir et historique. */
export function useMyMeetups() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const [meetups, setMeetups] = useState<Meetup[] | null>(null);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const fresh = await fetchMyMeetups();
      setMeetups(fresh);
      setError(false);
      if (userId) saveCache(userId, fresh);
    } catch (e) {
      console.warn(e);
      // Hors ligne : on garde ce qui est affiché, sinon les dernières infos connues.
      const cached = userId ? await readCache(userId) : null;
      if (cached) setMeetups((current) => current ?? cached);
      setError(true);
    }
  }, [userId]);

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
