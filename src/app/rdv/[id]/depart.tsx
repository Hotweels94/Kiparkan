import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { DepartureEditor, departureKindFromLabel } from '@/components/forms/DepartureEditor';
import { Button, IconButton, Screen, Text } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { computeDeparture, fetchMeetup, fetchMyDeparture, saveMyDeparture, type Departure } from '@/lib/meetups';
import type { TransportMode } from '@/lib/transport';

/** Modifier mon départ pour un rendez-vous (adresse et transport). */
export default function EditDepartureScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [departure, setDeparture] = useState<Departure | null>(null);
  const [transport, setTransport] = useState<TransportMode>(profile?.preferred_transport ?? 'transit');
  const [near, setNear] = useState<{ latitude: number; longitude: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetchMyDeparture(id), fetchMeetup(id)])
      .then(([mine, meetup]) => {
        if (mine?.departure) setDeparture({ ...mine.departure, kind: departureKindFromLabel(mine.departure.label) });
        if (mine?.transport) setTransport(mine.transport);
        if (meetup?.latitude != null && meetup.longitude != null) {
          setNear({ latitude: meetup.latitude, longitude: meetup.longitude });
        }
      })
      .catch((e) => console.warn(e))
      .finally(() => setLoading(false));
  }, [id]);

  const close = () => (router.canGoBack() ? router.back() : router.replace({ pathname: '/rdv/[id]', params: { id } }));

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await saveMyDeparture(id, departure, transport);
      // Nouveau trajet : on recalcule l'heure de départ avant de revenir au rendez-vous.
      if (departure) await computeDeparture(id);
      close();
    } catch (e) {
      console.warn(e);
      setError("Ton départ n'a pas pu être enregistré. Vérifie ta connexion et réessaie.");
      setSaving(false);
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Text variant="title" style={styles.title}>
          Mon départ
        </Text>
        <IconButton icon="close" onPress={close} accessibilityLabel="Fermer" />
      </View>
      {loading ? (
        <ActivityIndicator color={Colors.pink} />
      ) : (
        <>
          <DepartureEditor
            departure={departure}
            onDepartureChange={setDeparture}
            transport={transport}
            onTransportChange={setTransport}
            near={near}
          />
          {error ? (
            <Text variant="caption" color={Colors.danger}>
              {error}
            </Text>
          ) : null}
          <Button label="Enregistrer" onPress={save} loading={saving} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  title: { flex: 1 },
});
