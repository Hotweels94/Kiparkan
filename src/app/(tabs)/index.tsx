import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, RefreshControl, StyleSheet, View } from 'react-native';

import { MeetupRow } from '@/components/meetup/MeetupRow';
import { NextMeetupCard } from '@/components/meetup/NextMeetupCard';
import { Avatar, Card, EmptyState, Icon, Screen, Text } from '@/components/ui';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { formatToday } from '@/lib/format';
import { countResponses, fetchTrips, tripLabel, type Meetup, type MemberTrip } from '@/lib/meetups';
import { useMyMeetups } from '@/lib/use-my-meetups';

const openMeetup = (meetup: Meetup) => router.push({ pathname: '/rdv/[id]', params: { id: meetup.id } });

/** Accueil (V2-E15) : prochain rendez-vous avec l'heure de départ, puis les suivants. */
export default function HomeScreen() {
  const { profile } = useAuth();
  const firstName = profile?.first_name ?? '';
  const { loading, error, upcoming, refresh, refreshing, reload } = useMyMeetups();
  const [next, ...later] = upcoming;
  const nextId = next?.id;
  const userId = profile?.id;
  const [nextTrip, setNextTrip] = useState<{ meetupId: string; trip: MemberTrip | undefined } | null>(null);

  // Heure de départ du prochain rendez-vous (si l'abonnement la débloque).
  useFocusEffect(
    useCallback(() => {
      if (!nextId || !userId) return;
      fetchTrips(nextId)
        .then((trips) => setNextTrip({ meetupId: nextId, trip: trips.get(userId) }))
        .catch((e) => console.warn(e));
    }, [nextId, userId]),
  );
  const loadedTrip = nextTrip && nextTrip.meetupId === nextId ? nextTrip.trip : undefined;
  const trip = loadedTrip?.unlocked ? loadedTrip : null;
  const hint = !loadedTrip
    ? 'Ouvre le rendez-vous pour voir ton départ'
    : !loadedTrip.unlocked
      ? 'Heure de départ avec Kiparkan+'
      : 'Ouvre le rendez-vous pour calculer ton départ';
  const openNew = () => router.push('/rdv/nouveau');

  return (
    <Screen
      withTabBar
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={Colors.pink} />}>
      <View style={styles.header}>
        <View style={styles.greeting}>
          <Text variant="caption">{formatToday()}</Text>
          <Text variant="title">Salut {firstName} !</Text>
        </View>
        <Avatar id={profile?.id} name={firstName} uri={profile?.avatar_url} size={48} />
      </View>

      {loading ? (
        <ActivityIndicator color={Colors.pink} style={styles.loader} />
      ) : error && upcoming.length === 0 ? (
        <EmptyState
          pose="offline"
          title="Pas de connexion"
          message="Kip n'arrive pas à charger tes rendez-vous. Vérifie ta connexion."
          actionLabel="Réessayer"
          onAction={reload}
        />
      ) : next ? (
        <>
          <Text variant="overline">Ton prochain rendez-vous</Text>
          <NextMeetupCard
            title={next.title}
            placeName={next.placeName ?? next.address}
            arriveAt={next.arriveAt}
            departAt={trip?.departAt ?? null}
            tripLabel={trip ? tripLabel(trip) : null}
            hint={hint}
            people={next.members
              .filter((m) => m.response === 'going')
              .map((m) => ({ id: m.userId, name: m.firstName }))}
            {...countResponses(next)}
            onPress={() => openMeetup(next)}
          />
        </>
      ) : (
        <EmptyState
          title="Aucun rendez-vous prévu"
          message="Crée un rendez-vous, Kip calcule à quelle heure chacun doit partir."
          actionLabel="Nouveau rendez-vous"
          onAction={openNew}
        />
      )}

      {later.length > 0 ? (
        <>
          <Text variant="overline">Plus tard</Text>
          {later.map((meetup) => (
            <MeetupRow
              key={meetup.id}
              title={meetup.title}
              placeName={meetup.placeName ?? meetup.address}
              arriveAt={meetup.arriveAt}
              onPress={() => openMeetup(meetup)}
            />
          ))}
        </>
      ) : null}

      {!loading ? (
        <Card compact onPress={() => router.push('/rejoindre')} accessibilityLabel="Rejoindre avec un code">
          <View style={styles.joinRow}>
            <Icon name="plus" size={20} color={Colors.orange} />
            <Text variant="bodyStrong" style={styles.joinText}>
              J&apos;ai un code d&apos;invitation
            </Text>
            <Icon name="chevron" size={18} color={Colors.textSecondary} />
          </View>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  greeting: { flex: 1, gap: 4 },
  loader: { marginTop: 40 },
  joinRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  joinText: { flex: 1 },
});
