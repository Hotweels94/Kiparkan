import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { MeetupRow } from '@/components/meetup/MeetupRow';
import { NextMeetupCard } from '@/components/meetup/NextMeetupCard';
import { Avatar, EmptyState, Screen, Text } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { demoMeetups } from '@/lib/demo';
import { formatToday } from '@/lib/format';

// Rendez-vous de démonstration jusqu'au lot 3, où ils viennent de Supabase.
export default function HomeScreen() {
  const { profile } = useAuth();
  const firstName = profile?.first_name ?? '';
  const [next, ...later] = demoMeetups;
  const openNew = () => router.push('/rdv/nouveau');

  return (
    <Screen withTabBar>
      <View style={styles.header}>
        <View style={styles.greeting}>
          <Text variant="caption">{formatToday()}</Text>
          <Text variant="title">Salut {firstName} !</Text>
        </View>
        <Avatar id={profile?.id} name={firstName} uri={profile?.avatar_url} size={48} />
      </View>

      {next ? (
        <>
          <Text variant="overline">Ton prochain rendez-vous</Text>
          <NextMeetupCard {...next} />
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
            <MeetupRow key={meetup.id} title={meetup.title} placeName={meetup.placeName} arriveAt={meetup.arriveAt} />
          ))}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  greeting: { flex: 1, gap: 4 },
});
