import { router } from 'expo-router';
import { ActivityIndicator, RefreshControl, StyleSheet, View } from 'react-native';

import { MeetupRow } from '@/components/meetup/MeetupRow';
import { NextMeetupCard } from '@/components/meetup/NextMeetupCard';
import { Avatar, Card, EmptyState, Icon, Screen, Text } from '@/components/ui';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { formatToday } from '@/lib/format';
import { countResponses, type Meetup } from '@/lib/meetups';
import { useMyMeetups } from '@/lib/use-my-meetups';

const openMeetup = (meetup: Meetup) => router.push({ pathname: '/rdv/[id]', params: { id: meetup.id } });

/** Accueil (V2-E15) : prochain rendez-vous avec l'heure de départ, puis les suivants. */
export default function HomeScreen() {
  const { profile } = useAuth();
  const firstName = profile?.first_name ?? '';
  const { loading, error, upcoming, refresh, refreshing, reload } = useMyMeetups();
  const [next, ...later] = upcoming;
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
            departAt={null}
            tripLabel={null}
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
