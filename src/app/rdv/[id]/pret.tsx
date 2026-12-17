import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Kip } from '@/components/kip/Kip';
import { ItinerarySteps } from '@/components/meetup/ItinerarySteps';
import { Badge, Button, Card, Icon, Screen, Text } from '@/components/ui';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { formatCountdown, formatDayLabel, formatTime } from '@/lib/format';
import {
  computeDeparture,
  fetchMeetup,
  fetchMyDeparture,
  fetchTrips,
  tripLabel,
  type ComputeStatus,
  type Meetup,
  type MemberTrip,
} from '@/lib/meetups';

type Outcome = {
  meetup: Meetup | null;
  status: ComputeStatus;
  trip: MemberTrip | undefined;
};

/** Calcule mon heure de départ juste après la création du RDV. */
async function prepare(meetupId: string, userId: string | undefined): Promise<Outcome> {
  const [meetup, mine] = await Promise.all([fetchMeetup(meetupId), fetchMyDeparture(meetupId)]);
  if (!mine?.departure) return { meetup, status: 'no_origin', trip: undefined };
  const status = await computeDeparture(meetupId);
  const trips = await fetchTrips(meetupId).catch(() => new Map<string, MemberTrip>());
  return { meetup, status, trip: userId ? trips.get(userId) : undefined };
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * « Tu pars à 19 h 22 » (V2-E12) après la création, avec l'itinéraire.
 * Variantes : heure réservée à Kiparkan+ (avant le paywall P1), calcul impossible, départ pas encore choisi.
 */
export default function ReadyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, profile } = useAuth();
  const userId = session?.user.id;
  const [attempt, setAttempt] = useState(0);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  useEffect(() => {
    let alive = true;
    prepare(id, userId)
      .catch((e) => {
        console.warn(e);
        return { meetup: null, status: 'error' as const, trip: undefined };
      })
      .then((result) => {
        if (alive) setOutcome(result);
      });
    return () => {
      alive = false;
    };
  }, [id, userId, attempt]);

  const retry = () => {
    setOutcome(null);
    setAttempt((n) => n + 1);
  };
  const invite = () => router.replace({ pathname: '/rdv/[id]/inviter', params: { id } });
  const openMeetup = () => router.replace({ pathname: '/rdv/[id]', params: { id } });

  if (!outcome) {
    return (
      <Screen scroll={false} contentStyle={styles.center}>
        <Kip pose="departure" size={160} />
        <Text variant="heading" style={styles.centerText}>
          Kip calcule ton trajet…
        </Text>
        <ActivityIndicator color={Colors.pink} />
      </Screen>
    );
  }

  const { meetup, status, trip } = outcome;
  const header = meetup ? (
    <View style={styles.header}>
      <Text variant="heading">{meetup.title}</Text>
      <Badge
        tone="blue"
        icon={<Icon name="clock" size={14} strokeWidth={2.2} />}
        label={`${capitalize(formatDayLabel(meetup.arriveAt))} · arrivée ${formatTime(meetup.arriveAt)}`}
      />
    </View>
  ) : null;

  // Heure calculée et visible.
  if (status === 'ok' && trip?.unlocked && trip.departAt && meetup) {
    const label = tripLabel(trip);
    const reminder = profile?.reminder_minutes ?? 10;
    const reminderAt = new Date(trip.departAt.getTime() - reminder * 60000);
    return (
      <Screen>
        {header}
        <View style={styles.hero}>
          <Text secondary>Tu pars à</Text>
          <View style={styles.heroRow}>
            <Text variant="hero">{formatTime(trip.departAt)}</Text>
            <Badge tone="pink" label={formatCountdown(trip.departAt)} />
          </View>
          {label ? <Text secondary>{label}, marge comprise</Text> : null}
        </View>
        <Card>
          <Text variant="overline">Ton itinéraire</Text>
          <ItinerarySteps trip={trip} destination={meetup.placeName ?? meetup.address} arriveAt={meetup.arriveAt} />
        </Card>
        {reminder > 0 ? (
          <Card>
            <View style={styles.row}>
              <Icon name="bell" color={Colors.orange} />
              <View style={styles.flex}>
                <Text variant="bodyStrong">Rappel à {formatTime(reminderAt)}</Text>
                <Text variant="caption" secondary>
                  {reminder} min avant ton départ
                </Text>
              </View>
            </View>
          </Card>
        ) : null}
        <Button label="Inviter ma bande" onPress={invite} />
        <View style={styles.bottom} />
      </Screen>
    );
  }

  // Organisateur sans Kiparkan+ : l'heure existera, mais elle est réservée aux abonnés.
  if (status === 'locked' || (status === 'ok' && !trip?.unlocked)) {
    return (
      <Screen>
        {header}
        <View style={styles.centerBlock}>
          <Kip pose="premium" size={150} />
          <Text variant="title" style={styles.centerText}>
            Ton heure de départ est prête !
          </Text>
        </View>
        <Card>
          <Text secondary>Tu pars à</Text>
          <View style={styles.masked}>
            <Text style={styles.maskedText}>•• h ••</Text>
            <Icon name="lock" color={Colors.textSecondary} />
          </View>
          <Text variant="caption" secondary>
            Avec Kiparkan+, Kip offre à toute ta bande son itinéraire, son heure de départ et le rappel « Pars dans 10
            min ». L&apos;abonnement arrive très bientôt dans l&apos;app.
          </Text>
        </Card>
        <Button label="Inviter ma bande" onPress={invite} />
        <Button label="Voir le rendez-vous" variant="ghost" onPress={openMeetup} />
      </Screen>
    );
  }

  // Départ pas encore choisi : on peut inviter tout de suite.
  if (status === 'no_origin') {
    return (
      <Screen>
        {header}
        <View style={styles.centerBlock}>
          <Kip pose="organize" size={150} />
          <Text variant="title" style={styles.centerText}>
            Rendez-vous créé !
          </Text>
          <Text secondary style={styles.centerText}>
            Dis à Kip d&apos;où tu pars depuis la page du rendez-vous pour avoir ton heure de départ.
          </Text>
        </View>
        <Button label="Inviter ma bande" onPress={invite} />
        <Button label="Voir le rendez-vous" variant="ghost" onPress={openMeetup} />
      </Screen>
    );
  }

  // Calcul impossible (réseau, service de trajets en panne) : le RDV existe quand même.
  return (
    <Screen>
      {header}
      <View style={styles.centerBlock}>
        <Kip pose="offline" size={150} />
        <Text variant="title" style={styles.centerText}>
          Ton rendez-vous est bien créé.
        </Text>
        <Text secondary style={styles.centerText}>
          On n&apos;arrive pas à calculer les trajets pour l&apos;instant. Les heures de départ arrivent dès que ça
          revient, on te prévient.
        </Text>
      </View>
      <Button label="Réessayer" onPress={retry} />
      <Button label="Inviter quand même" variant="secondary" onPress={invite} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', gap: Spacing.lg },
  centerText: { textAlign: 'center' },
  centerBlock: { alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.lg },
  header: { gap: Spacing.sm, alignItems: 'flex-start', paddingTop: Spacing.sm },
  hero: { gap: 4, paddingVertical: Spacing.md },
  heroRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  flex: { flex: 1, gap: 2 },
  masked: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.chip,
    alignSelf: 'flex-start',
  },
  maskedText: { fontFamily: Fonts.black, fontSize: 44, color: Colors.textSecondary, letterSpacing: 2 },
  bottom: { height: Spacing.xxl },
});
