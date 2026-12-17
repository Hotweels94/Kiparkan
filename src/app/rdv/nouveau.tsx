import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AddressSearchModal } from '@/components/forms/AddressSearchModal';
import { DateTimeField } from '@/components/forms/DateTimeField';
import { DepartureEditor } from '@/components/forms/DepartureEditor';
import { Kip } from '@/components/kip/Kip';
import { Button, Icon, IconButton, Screen, SelectField, Text, TextField } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import type { AddressResult } from '@/lib/geocoding';
import {
  computeDeparture,
  createMeetup,
  fetchMeetup,
  MAX_MONTHS_AHEAD,
  meetupPlace,
  saveMyDeparture,
  TITLE_MAX,
  updateMeetup,
  type Departure,
} from '@/lib/meetups';
import { registerForPush } from '@/lib/notifications';
import type { TransportMode } from '@/lib/transport';

/** Par défaut : ce soir 20 h, ou demain 20 h s'il est déjà tard. */
function defaultArrival(now = new Date()) {
  const date = new Date(now);
  if (now.getHours() >= 18) date.setDate(date.getDate() + 1);
  date.setHours(20, 0, 0, 0);
  return date;
}

function addMonths(date: Date, months: number) {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  return next;
}

function validateArrival(arriveAt: Date) {
  const now = new Date();
  if (arriveAt.getTime() < now.getTime() + 5 * 60 * 1000) {
    return "Cette heure est déjà passée : choisis une heure d'arrivée à venir.";
  }
  if (arriveAt > addMonths(now, MAX_MONTHS_AHEAD)) return `Kip voit jusqu'à ${MAX_MONTHS_AHEAD} mois à l'avance, pas plus.`;
  return null;
}

/**
 * Création de RDV (V2-E07 à E10) : quoi, où, quand, et mon départ.
 * `?modifier=<id>` : l'organisateur modifie un RDV. `?refaire=<id>` : nouveau RDV au même endroit (P6).
 */
export default function NewMeetupScreen() {
  const { modifier, refaire } = useLocalSearchParams<{ modifier?: string; refaire?: string }>();
  const editing = !!modifier;
  const { profile } = useAuth();
  const [title, setTitle] = useState('');
  const [place, setPlace] = useState<AddressResult | null>(null);
  const [placeName, setPlaceName] = useState('');
  const [arriveAt, setArriveAt] = useState(defaultArrival);
  const [departure, setDeparture] = useState<Departure | null>(null);
  const [transport, setTransport] = useState<TransportMode>(profile?.preferred_transport ?? 'transit');
  const [searching, setSearching] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [timeError, setTimeError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Pré-remplissage pour modifier ou refaire un rendez-vous.
  useEffect(() => {
    const sourceId = modifier ?? refaire;
    if (!sourceId) return;
    fetchMeetup(sourceId)
      .then((m) => {
        if (!m) return;
        setTitle(m.title);
        setPlace(meetupPlace(m));
        setPlaceName(m.placeName ?? '');
        if (modifier) setArriveAt(m.arriveAt);
      })
      .catch((e) => console.warn(e));
  }, [modifier, refaire]);

  const limits = useMemo(() => {
    const now = new Date();
    return { min: now, max: addMonths(now, MAX_MONTHS_AHEAD) };
  }, []);

  const placeError = submitted && !place ? 'Choisis où vous vous retrouvez.' : null;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const submit = async () => {
    setSubmitted(true);
    setError(null);
    const arrivalError = validateArrival(arriveAt);
    setTimeError(arrivalError);
    if (!place || arrivalError) return;
    setSaving(true);
    if (modifier) {
      try {
        await updateMeetup(modifier, { title, placeName, place, arriveAt });
        // Nouveau lieu ou nouvelle heure : on relance le calcul pour tout le groupe.
        computeDeparture(modifier, 'all');
        close();
      } catch (e) {
        console.warn(e);
        setError("Le rendez-vous n'a pas pu être modifié. Vérifie ta connexion et réessaie.");
        setSaving(false);
      }
      return;
    }
    try {
      const id = await createMeetup({ title, placeName, place, arriveAt });
      try {
        await saveMyDeparture(id, departure, transport);
      } catch (e) {
        // Le rendez-vous existe : le départ pourra être repris depuis sa page.
        console.warn(e);
      }
      // Première création : Kip demande l'autorisation des notifications (rappels de départ, réponses).
      registerForPush({ ask: true });
      router.replace({ pathname: '/rdv/[id]', params: { id, nouveau: '1' } });
    } catch (e) {
      console.warn(e);
      setError("Le rendez-vous n'a pas pu être créé. Vérifie ta connexion et réessaie.");
      setSaving(false);
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Text variant="title" style={styles.headerTitle}>
          {editing ? 'Modifier le rendez-vous' : 'Nouveau rendez-vous'}
        </Text>
        <IconButton icon="close" onPress={close} accessibilityLabel="Fermer" />
      </View>

      <View style={styles.intro}>
        <Kip pose="happy" size={64} />
        <Text secondary style={styles.introText}>
          {editing
            ? 'Le groupe sera prévenu du changement et Kip recalculera les heures de départ.'
            : 'Dis à Kip où et quand vous vous retrouvez. Chacun recevra son heure de départ.'}
        </Text>
      </View>

      <TextField
        label="Nom du rendez-vous"
        value={title}
        onChangeText={setTitle}
        placeholder="Anniv de Karim, foot du jeudi…"
        maxLength={TITLE_MAX}
        returnKeyType="next"
      />

      <SelectField
        label="Où ?"
        value={place?.name}
        detail={place?.city}
        placeholder="Chercher une adresse"
        icon={<Icon name="pin" size={18} color={Colors.orange} />}
        onPress={() => setSearching(true)}
        error={placeError}
      />
      <TextField
        label="Nom du lieu (facultatif)"
        value={placeName}
        onChangeText={setPlaceName}
        placeholder="Chez Karim, Le Perchoir…"
        maxLength={80}
      />

      <DateTimeField
        value={arriveAt}
        onChange={(date) => {
          setArriveAt(date);
          setTimeError(null);
        }}
        minimumDate={limits.min}
        maximumDate={limits.max}
        error={timeError}
      />

      {!editing ? (
        <View style={styles.section}>
          <Text variant="overline">Mon départ</Text>
          <DepartureEditor
            departure={departure}
            onDepartureChange={setDeparture}
            transport={transport}
            onTransportChange={setTransport}
            near={place}
          />
        </View>
      ) : null}

      {error ? (
        <Text variant="caption" color={Colors.danger}>
          {error}
        </Text>
      ) : null}
      <Button label={editing ? 'Enregistrer' : 'Créer le rendez-vous'} onPress={submit} loading={saving} />
      <View style={styles.bottom} />

      <AddressSearchModal
        visible={searching}
        title="Où vous retrouvez-vous ?"
        near={departure}
        onClose={() => setSearching(false)}
        onSelect={setPlace}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  headerTitle: { flex: 1 },
  intro: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  introText: { flex: 1 },
  section: { gap: Spacing.md, marginTop: Spacing.sm },
  bottom: { height: Spacing.xxl },
});
