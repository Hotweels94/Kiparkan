import { router } from 'expo-router';
import { ActivityIndicator, RefreshControl, StyleSheet } from 'react-native';

import { MeetupRow } from '@/components/meetup/MeetupRow';
import { EmptyState, Screen, Text } from '@/components/ui';
import { Colors } from '@/constants/theme';
import { useMyMeetups } from '@/lib/use-my-meetups';

/** Historique (V2-E20) : rendez-vous passés ou annulés, du plus récent au plus ancien. */
export default function HistoryScreen() {
  const { loading, error, past, refresh, refreshing, reload } = useMyMeetups();

  return (
    <Screen
      withTabBar
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={Colors.pink} />}>
      <Text variant="title">Historique</Text>
      {loading ? (
        <ActivityIndicator color={Colors.pink} style={styles.loader} />
      ) : error && past.length === 0 ? (
        <EmptyState
          pose="offline"
          title="Pas de connexion"
          message="Kip n'arrive pas à charger ton historique. Vérifie ta connexion."
          actionLabel="Réessayer"
          onAction={reload}
        />
      ) : past.length === 0 ? (
        <EmptyState
          title="Pas encore de rendez-vous passé"
          message="Tes rendez-vous arrivent ici 3 h après l'heure d'arrivée."
        />
      ) : (
        past.map((meetup) => (
          <MeetupRow
            key={meetup.id}
            title={meetup.title}
            placeName={meetup.placeName ?? meetup.address}
            arriveAt={meetup.arriveAt}
            cancelled={meetup.status === 'cancelled'}
            onPress={() => router.push({ pathname: '/rdv/[id]', params: { id: meetup.id } })}
          />
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: 40 },
});
