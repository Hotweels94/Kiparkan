import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Kip } from '@/components/kip/Kip';
import { Button, Screen, Text } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { formatTime } from '@/lib/format';
import { fetchMeetup, fetchTrips, tripLabel, type Meetup, type MemberTrip } from '@/lib/meetups';

/** Plein écran « C'est l'heure, file ! » (V2-E24), quand on ouvre la notification de départ. */
export default function GoNowScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const userId = session?.user.id;
  const [data, setData] = useState<{ meetup: Meetup | null; trip?: MemberTrip } | null>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([fetchMeetup(id), fetchTrips(id).catch(() => new Map<string, MemberTrip>())])
      .then(([meetup, trips]) => ({ meetup, trip: userId ? trips.get(userId) : undefined }))
      .catch(() => ({ meetup: null }))
      .then((result) => {
        if (alive) setData(result);
      });
    return () => {
      alive = false;
    };
  }, [id, userId]);

  const meetup = data?.meetup;
  const place = meetup ? (meetup.placeName ?? meetup.address) : null;
  const label = data?.trip?.unlocked ? tripLabel(data.trip) : null;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <Screen scroll={false} contentStyle={styles.root}>
      <View style={styles.top}>
        <Text variant="overline" color={Colors.pink}>
          Rappel de départ
        </Text>
        <Kip pose="run" size={230} />
        <Text variant="title" style={styles.center}>
          C&apos;est l&apos;heure, file !
        </Text>
        {meetup ? (
          <Text secondary style={styles.center}>
            Pars maintenant pour arriver pile à {formatTime(meetup.arriveAt)}
            {place ? ` à ${place}` : ''}.
          </Text>
        ) : null}
        {label ? (
          <Text variant="bodyStrong" style={styles.center}>
            {label}
          </Text>
        ) : null}
      </View>
      <View style={styles.actions}>
        <Button label="Voir mon itinéraire" onPress={() => router.replace({ pathname: '/rdv/[id]', params: { id } })} />
        <Button label="Fermer" variant="ghost" onPress={close} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { justifyContent: 'space-between', paddingVertical: Spacing.xxl },
  top: { alignItems: 'center', gap: Spacing.md, paddingTop: Spacing.xxl },
  center: { textAlign: 'center' },
  actions: { gap: Spacing.sm },
});
