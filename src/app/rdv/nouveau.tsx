import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AddressSearchModal } from '@/components/forms/AddressSearchModal';
import { DateTimeField } from '@/components/forms/DateTimeField';
import { DepartureEditor } from '@/components/forms/DepartureEditor';
import { Kip } from '@/components/kip/Kip';
import { PlaceMap } from '@/components/map';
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
 * Création de RDV en 3 étapes (V2-E07, E09, E10) : où et quand, d'où je pars, comment j'y vais.
 * `?modifier=<id>` : l'organisateur modifie un RDV (étape 1 seulement).
 * `?refaire=<id>` : nouveau RDV au même endroit (P6).
 */
export default function NewMeetupScreen() {
  const { modifier, refaire } = useLocalSearchParams<{ modifier?: string; refaire?: string }>();
  const editing = !!modifier;
  const { profile } = useAuth();
  const [step, setStep] = useState<1 | 2 | 3>(1);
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
  const back = () => (step === 1 ? close() : setStep((step - 1) as 1 | 2));

  /** Étape 1 validée : lieu choisi et heure possible. */
  const checkFirstStep = () => {
    setSubmitted(true);
    const arrivalError = validateArrival(arriveAt);
    setTimeError(arrivalError);
    return !!place && !arrivalError;
  };

  const saveChanges = async () => {
    if (!modifier || !place || !checkFirstStep()) return;
    setSaving(true);
    setError(null);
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
  };

  const create = async () => {
    if (!place || !checkFirstStep()) {
      setStep(1);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const id = await createMeetup({ title, placeName, place, arriveAt });
      try {
        await saveMyDeparture(id, departure, transport);
      } catch (e) {
        // Le rendez-vous existe : le départ pourra être repris depuis sa page.
        console.warn(e);
      }
      // Écran « Tu pars à » (V2-E12) : il lance le calcul et enchaîne sur l'invitation.
      router.replace({ pathname: '/rdv/[id]/pret', params: { id } });
    } catch (e) {
      console.warn(e);
      setError("Le rendez-vous n'a pas pu être créé. Vérifie ta connexion et réessaie.");
      setSaving(false);
    }
  };

  const next = () => {
    if (step === 1) {
      if (checkFirstStep()) setStep(2);
      return;
    }
    if (step === 2) {
      setStep(3);
      return;
    }
    create();
  };

  const STEP_TITLES = { 1: "C'est où et quand ?", 2: "D'où tu pars ?", 3: 'Comment tu y vas ?' } as const;

  return (
    <Screen>
      <View style={styles.header}>
        <IconButton icon={step === 1 ? 'close' : 'back'} onPress={back} accessibilityLabel={step === 1 ? 'Fermer' : 'Retour'} />
        <Text variant="caption" secondary style={styles.headerTitle}>
          {editing ? 'Modifier le rendez-vous' : `Nouveau rendez-vous ${step}/3`}
        </Text>
      </View>

      {!editing ? (
        <View style={styles.progress}>
          {[1, 2, 3].map((i) => (
            <View key={i} style={[styles.progressBar, i <= step && styles.progressOn]} />
          ))}
        </View>
      ) : null}

      <View style={styles.intro}>
        <Kip pose={step === 1 ? 'organize' : 'departure'} size={64} />
        <View style={styles.introText}>
          <Text variant="title">{editing ? 'On change quoi ?' : STEP_TITLES[step]}</Text>
          {editing ? (
            <Text secondary>Le groupe sera prévenu et Kip recalculera les heures de départ.</Text>
          ) : step === 2 ? (
            <Text secondary>Pour calculer ton trajet, Kip utilise ta position seulement quand l&apos;app est ouverte.</Text>
          ) : step === 3 ? (
            <Text secondary>On s&apos;en souviendra pour la prochaine fois.</Text>
          ) : null}
        </View>
      </View>

      {step === 1 ? (
        <>
          <TextField
            label="Nom (facultatif)"
            value={title}
            onChangeText={setTitle}
            placeholder="Anniv de Karim, foot du jeudi…"
            maxLength={TITLE_MAX}
            returnKeyType="next"
          />

          <SelectField
            label="Lieu"
            value={place?.name}
            detail={place?.city}
            placeholder="Chercher une adresse"
            icon={<Icon name="pin" size={18} color={Colors.orange} />}
            onPress={() => setSearching(true)}
            error={placeError}
          />
          {place ? <PlaceMap latitude={place.latitude} longitude={place.longitude} height={140} /> : null}
          {place ? (
            <TextField
              label="Nom du lieu (facultatif)"
              value={placeName}
              onChangeText={setPlaceName}
              placeholder="Chez Karim, Le Perchoir…"
              maxLength={80}
            />
          ) : null}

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
        </>
      ) : (
        <DepartureEditor
          departure={departure}
          onDepartureChange={setDeparture}
          transport={transport}
          onTransportChange={setTransport}
          near={place}
          layout="cards"
          part={step === 2 ? 'origin' : 'transport'}
        />
      )}

      {error ? (
        <Text variant="caption" color={Colors.danger}>
          {error}
        </Text>
      ) : null}
      {editing ? (
        <Button label="Enregistrer" onPress={saveChanges} loading={saving} />
      ) : (
        <Button
          label={step === 1 ? 'Continuer' : step === 2 ? (departure ? 'Continuer' : 'Je choisirai plus tard') : 'Calculer mon heure de départ'}
          onPress={next}
          loading={saving}
        />
      )}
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
  progress: { flexDirection: 'row', gap: 6 },
  progressBar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: Colors.chip },
  progressOn: { backgroundColor: Colors.pink },
  intro: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  introText: { flex: 1, gap: 4 },
  bottom: { height: Spacing.xxl },
});
