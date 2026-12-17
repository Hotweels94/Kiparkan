import * as Clipboard from 'expo-clipboard';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, Share, StyleSheet, View } from 'react-native';

import { Kip } from '@/components/kip/Kip';
import { PlaceMap } from '@/components/map';
import { DepartureTime } from '@/components/meetup/DepartureTime';
import { Avatar, Badge, Button, Card, Chip, EmptyState, Icon, IconButton, Screen, Text } from '@/components/ui';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { formatDayLabel, formatTime } from '@/lib/format';
import {
  cancelMeetup,
  computeDeparture,
  countResponses,
  fetchTrips,
  leaveMeetup,
  respondToMeetup,
  fetchMeetup,
  fetchMyDeparture,
  inviteMessage,
  isUpcoming,
  subscribeToMeetup,
  type Departure,
  type Meetup,
  type MemberResponse,
  type MemberTrip,
} from '@/lib/meetups';
import { getPushPermission } from '@/lib/notifications';
import { transportIcon, transportLabel, type TransportMode } from '@/lib/transport';

const RESPONSE_LABEL: Record<MemberResponse, string> = {
  going: 'Vient',
  pending: 'En attente',
  not_going: 'Ne vient pas',
};

const RESPONSE_COLOR: Record<MemberResponse, string> = {
  going: Colors.success,
  pending: Colors.textSecondary,
  not_going: Colors.danger,
};

function memberSubtitle(role: Meetup['members'][number]['role'], trip: MemberTrip | undefined) {
  const parts = [];
  if (role === 'organizer') parts.push('Organise');
  if (trip?.unlocked && trip.tripMinutes != null) parts.push(`${trip.tripMinutes} min`);
  return parts.join(' · ');
}

type Tab = 'group' | 'chat' | 'vote';
const TABS: { key: Tab; label: string; locked: boolean }[] = [
  { key: 'group', label: 'Le groupe', locked: false },
  { key: 'chat', label: 'Chat', locked: true },
  { key: 'vote', label: 'Vote', locked: true },
];

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Page d'un rendez-vous (V2-E12 et suivants) : infos, mon départ, code à partager, participants. */
export default function MeetupScreen() {
  const { id, nouveau, rejoint } = useLocalSearchParams<{ id: string; nouveau?: string; rejoint?: string }>();
  const { session, profile } = useAuth();
  const userId = session?.user.id;
  const [meetup, setMeetup] = useState<Meetup | null>(null);
  const [mine, setMine] = useState<{ departure: Departure | null; transport: TransportMode | null } | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [responding, setResponding] = useState(false);
  const [trips, setTrips] = useState<Map<string, MemberTrip>>(new Map());
  const [computing, setComputing] = useState(false);
  const [computeFailed, setComputeFailed] = useState(false);
  const autoComputed = useRef(false);
  const [tab, setTab] = useState<Tab>('group');

  const compute = useCallback(async () => {
    setComputing(true);
    setComputeFailed(false);
    const status = await computeDeparture(id);
    setComputeFailed(status === 'error');
    setTrips(await fetchTrips(id).catch(() => new Map()));
    setComputing(false);
  }, [id]);

  const load = useCallback(async () => {
    try {
      const [m, d, t] = await Promise.all([fetchMeetup(id), fetchMyDeparture(id), fetchTrips(id)]);
      setMeetup(m);
      setMine(d);
      setTrips(t);
      setFailed(false);
      // Départ renseigné mais pas encore calculé (juste après la création) : on lance le calcul une fois.
      const myTrip = session ? t.get(session.user.id) : undefined;
      if (m && isUpcoming(m) && d?.departure && myTrip?.unlocked && !myTrip.departAt && !autoComputed.current) {
        autoComputed.current = true;
        compute();
      }
    } catch (e) {
      console.warn(e);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [id, session, compute]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // Réponses, heures calculées, modifications : la page se met à jour toute seule.
  useEffect(() => subscribeToMeetup(id, () => load()), [id, load]);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (loading) {
    return (
      <Screen scroll={false} contentStyle={styles.center}>
        <ActivityIndicator color={Colors.pink} />
      </Screen>
    );
  }

  if (!meetup) {
    return (
      <Screen>
        <IconButton icon="back" onPress={back} accessibilityLabel="Retour" />
        <EmptyState
          pose={failed ? 'offline' : 'lost'}
          title={failed ? 'Pas de connexion' : 'Rendez-vous introuvable'}
          message={
            failed
              ? "Kip n'arrive pas à charger ce rendez-vous. Vérifie ta connexion."
              : "Il a peut-être été supprimé, ou tu ne fais plus partie du groupe."
          }
          actionLabel={failed ? 'Réessayer' : "Retour à l'accueil"}
          onAction={failed ? load : () => router.replace('/')}
        />
      </Screen>
    );
  }

  const isOrganizer = meetup.organizerId === userId;
  const upcoming = isUpcoming(meetup);
  const cancelled = meetup.status === 'cancelled';
  const { going, pending } = countResponses(meetup);
  const day = formatDayLabel(meetup.arriveAt);
  const relativeDays = ['Ce soir', "Aujourd'hui", 'Demain'];
  const when = `${relativeDays.includes(day) ? day.toLowerCase() : `le ${day}`} à ${formatTime(meetup.arriveAt)}`;
  const organizerName = meetup.members.find((m) => m.role === 'organizer')?.firstName ?? profile?.first_name ?? '';

  const share = async () => {
    try {
      await Share.share({ message: inviteMessage(meetup, organizerName, when) });
    } catch (e) {
      console.warn(e);
    }
  };

  const copyCode = async () => {
    await Clipboard.setStringAsync(meetup.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const doCancel = async () => {
    setCancelling(true);
    try {
      await cancelMeetup(meetup.id);
      await load();
    } catch (e) {
      console.warn(e);
      Alert.alert('Oups', "Le rendez-vous n'a pas pu être annulé. Réessaie.");
    } finally {
      setCancelling(false);
    }
  };

  const confirmCancel = () => {
    const message = 'Tout le groupe verra que le rendez-vous est annulé.';
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(`Annuler le rendez-vous ? ${message}`)) doCancel();
      return;
    }
    Alert.alert('Annuler le rendez-vous ?', message, [
      { text: 'Garder', style: 'cancel' },
      { text: 'Annuler le RDV', style: 'destructive', onPress: doCancel },
    ]);
  };

  const me = meetup.members.find((m) => m.userId === userId);

  const respond = async (response: 'going' | 'not_going') => {
    if (me?.response === response) return;
    setResponding(true);
    try {
      await respondToMeetup(meetup.id, response);
      await load();
      // Première réponse : Kip explique pourquoi il veut envoyer des notifications (V2-E14).
      if (response === 'going' && (await getPushPermission()) === 'undetermined') router.push('/autoriser-notifications');
    } catch (e) {
      console.warn(e);
      Alert.alert('Oups', "Ta réponse n'a pas pu être enregistrée. Réessaie.");
    } finally {
      setResponding(false);
    }
  };

  const doLeave = async () => {
    try {
      await leaveMeetup(meetup.id);
      router.replace('/');
    } catch (e) {
      console.warn(e);
      Alert.alert('Oups', "Impossible de quitter le groupe pour l'instant. Réessaie.");
    }
  };

  const confirmLeave = () => {
    const message = "Tu ne verras plus ce rendez-vous. Tu pourras revenir avec le code.";
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(`Quitter le groupe ? ${message}`)) doLeave();
      return;
    }
    Alert.alert('Quitter le groupe ?', message, [
      { text: 'Rester', style: 'cancel' },
      { text: 'Quitter', style: 'destructive', onPress: doLeave },
    ]);
  };

  return (
    <Screen>
      <View style={styles.header}>
        <IconButton icon="back" onPress={back} accessibilityLabel="Retour" />
        {cancelled ? <Badge tone="pink" label="Annulé" /> : !upcoming ? <Badge label="Passé" /> : null}
      </View>

      {nouveau === '1' && upcoming ? (
        <View style={styles.created}>
          <Kip pose="organize" size={84} />
          <View style={styles.createdText}>
            <Text variant="heading">Rendez-vous créé !</Text>
            <Text secondary>Envoie le code à ta bande pour qu&apos;ils te rejoignent.</Text>
          </View>
        </View>
      ) : null}

      {rejoint === '1' && upcoming ? (
        <View style={styles.created}>
          <Kip pose="hello" size={84} />
          <View style={styles.createdText}>
            <Text variant="heading">Tu es dans le groupe !</Text>
            <Text secondary>Dis à Kip d&apos;où tu pars pour avoir ton heure de départ.</Text>
          </View>
        </View>
      ) : null}

      <Card>
        <Badge
          tone={upcoming ? 'blue' : 'neutral'}
          icon={<Icon name="clock" size={14} strokeWidth={2.2} />}
          label={`${capitalize(formatDayLabel(meetup.arriveAt))} · arrivée ${formatTime(meetup.arriveAt)}`}
        />
        <Text variant="title">{meetup.title}</Text>
        <View style={styles.place}>
          <Icon name="pin" size={18} color={Colors.orange} />
          <View style={styles.placeTexts}>
            {meetup.placeName ? <Text variant="bodyStrong">{meetup.placeName}</Text> : null}
            <Text variant="caption" secondary>
              {meetup.address}
            </Text>
          </View>
        </View>
        {meetup.latitude != null && meetup.longitude != null ? (
          <PlaceMap latitude={meetup.latitude} longitude={meetup.longitude} height={130} />
        ) : null}
      </Card>

      {!isOrganizer && upcoming ? (
        <Card>
          <Text variant="overline">Tu viens ?</Text>
          <View style={styles.rsvp}>
            <Chip
              label="Je viens"
              selected={me?.response === 'going'}
              onPress={() => respond('going')}
              icon={<Icon name="check" size={16} />}
            />
            <Chip
              label="Je ne viens pas"
              selected={me?.response === 'not_going'}
              onPress={() => respond('not_going')}
              icon={<Icon name="close" size={16} />}
            />
            {responding ? <ActivityIndicator color={Colors.pink} /> : null}
          </View>
        </Card>
      ) : null}

      {upcoming && me?.response !== 'not_going' ? (
        <Card onPress={() => router.push({ pathname: '/rdv/[id]/depart', params: { id: meetup.id } })}>
          <View style={styles.rowBetween}>
            <Text variant="overline">Mon départ</Text>
            <Text variant="caption" color={Colors.pink}>
              Modifier
            </Text>
          </View>
          <View style={styles.place}>
            <Icon name={transportIcon(mine?.transport)} size={20} color={Colors.orange} />
            <View style={styles.placeTexts}>
              <Text variant="bodyStrong">
                {mine?.departure ? mine.departure.label : "Indique d'où tu pars"}
              </Text>
              <Text variant="caption" secondary>
                {transportLabel(mine?.transport)}
              </Text>
            </View>
          </View>
          <View style={styles.divider} />
          <DepartureTime
            trip={userId ? trips.get(userId) : undefined}
            hasDeparture={!!mine?.departure}
            computing={computing}
            failed={computeFailed}
            onRetry={compute}
            isOrganizer={isOrganizer}
            organizerName={organizerName}
          />
        </Card>
      ) : null}

      {!isOrganizer && upcoming && me?.response === 'going' && !trips.get(userId ?? '')?.unlocked ? (
        <Card>
          <View style={styles.created}>
            <Kip pose="organize" size={72} />
            <View style={styles.createdText}>
              <Text variant="bodyStrong">Et si c&apos;était toi l&apos;orga ?</Text>
              <Text variant="caption" secondary>
                Crée ton rendez-vous et offre l&apos;heure de départ à toute ta bande.
              </Text>
            </View>
          </View>
          <Button label="Organiser mon rendez-vous" variant="secondary" onPress={() => router.push('/rdv/nouveau')} />
        </Card>
      ) : null}

      {upcoming ? (
        <Card>
          <View style={styles.rowBetween}>
            <Text variant="overline">Inviter ta bande</Text>
            <Pressable onPress={copyCode} accessibilityRole="button" accessibilityLabel={`Copier le code ${meetup.inviteCode}`}>
              <Text style={styles.code}>{meetup.inviteCode}</Text>
            </Pressable>
          </View>
          <Text variant="caption" secondary>
            {copied ? 'Code copié !' : 'Tes potes entrent ce code dans Kiparkan pour rejoindre le groupe.'}
          </Text>
          {isOrganizer ? (
            <Button
              label="Inviter des amis"
              onPress={() => router.push({ pathname: '/rdv/[id]/inviter', params: { id: meetup.id } })}
            />
          ) : (
            <Button label="Partager l'invitation" onPress={share} />
          )}
        </Card>
      ) : null}

      <View style={styles.tabs}>
        {TABS.map((t) => (
          <Pressable
            key={t.key}
            onPress={() => setTab(t.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === t.key }}
            style={[styles.tab, tab === t.key && styles.tabOn]}>
            {t.locked ? <Icon name="lock" size={14} color={tab === t.key ? Colors.text : Colors.textSecondary} /> : null}
            <Text variant="caption" color={tab === t.key ? Colors.text : Colors.textSecondary}>
              {t.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {tab === 'group' ? (
        <>
          <View style={styles.rowBetween}>
            <Text variant="overline">Qui vient</Text>
            <Text variant="caption" secondary>
              {going} {going > 1 ? 'viennent' : 'vient'}
              {pending > 0 ? ` · ${pending} en attente` : ''}
            </Text>
          </View>
          <Card>
            {meetup.members.map((member) => {
              const trip = trips.get(member.userId);
              const subtitle = memberSubtitle(member.role, trip);
              return (
                <View key={member.userId} style={styles.member}>
                  <Avatar id={member.userId} name={member.firstName} uri={member.avatarUrl} size={40} />
                  <View style={styles.placeTexts}>
                    <Text variant="bodyStrong">
                      {member.firstName}
                      {member.userId === userId ? ' (toi)' : ''}
                    </Text>
                    <Text variant="caption" color={RESPONSE_COLOR[member.response]}>
                      {RESPONSE_LABEL[member.response]}
                      {subtitle ? <Text variant="caption" secondary>{` · ${subtitle}`}</Text> : null}
                    </Text>
                  </View>
                  {member.response === 'going' && upcoming ? (
                    trip?.unlocked && trip.departAt ? (
                      <Text variant="bodyStrong">{formatTime(trip.departAt)}</Text>
                    ) : !trip?.unlocked ? (
                      <View style={styles.maskedTime}>
                        <Icon name="lock" size={12} color={Colors.textSecondary} />
                        <Text variant="caption" secondary>
                          masquée
                        </Text>
                      </View>
                    ) : null
                  ) : null}
                </View>
              );
            })}
            {meetup.members.length === 1 && upcoming ? (
              <Text variant="caption" secondary>
                Personne d&apos;autre pour l&apos;instant. Invite tes potes avec le code.
              </Text>
            ) : null}
          </Card>
          {upcoming && !trips.get(userId ?? '')?.unlocked && going > 0 ? (
            <View style={styles.banner}>
              <Icon name="lock" size={18} color={Colors.orange} />
              <View style={styles.placeTexts}>
                <Text variant="bodyStrong">Offre l&apos;heure de départ au groupe</Text>
                <Text variant="caption" secondary>
                  Itinéraire, rappels, chat et vote avec Kiparkan+, bientôt dans l&apos;app.
                </Text>
              </View>
            </View>
          ) : null}
        </>
      ) : (
        <Card>
          <View style={styles.created}>
            <Kip pose="premium" size={84} />
            <View style={styles.createdText}>
              <Text variant="bodyStrong">{tab === 'chat' ? 'Discutez dans l’app' : 'Votez pour le lieu ou l’heure'}</Text>
              <Text variant="caption" secondary>
                {tab === 'chat'
                  ? 'Le chat du groupe arrive avec Kiparkan+. Fini les messages perdus dans 4 conversations.'
                  : 'Les votes arrivent avec Kiparkan+ : chacun propose, le groupe choisit.'}
              </Text>
            </View>
          </View>
        </Card>
      )}

      {isOrganizer && upcoming ? (
        <>
          <Button
            label="Modifier le rendez-vous"
            variant="secondary"
            onPress={() => router.push({ pathname: '/rdv/nouveau', params: { modifier: meetup.id } })}
          />
          <Button label="Annuler le rendez-vous" variant="ghost" onPress={confirmCancel} loading={cancelling} />
        </>
      ) : null}
      {!upcoming ? (
        <Button
          label="Refaire ce rendez-vous"
          variant="secondary"
          onPress={() => router.push({ pathname: '/rdv/nouveau', params: { refaire: meetup.id } })}
        />
      ) : null}
      {!isOrganizer && me ? <Button label="Quitter le groupe" variant="ghost" onPress={confirmLeave} /> : null}
      <View style={styles.bottom} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  created: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  createdText: { flex: 1, gap: 4 },
  place: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  placeTexts: { flex: 1, gap: 2 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  code: { fontFamily: Fonts.black, fontSize: 22, letterSpacing: 4, color: Colors.text },
  divider: { height: 1, backgroundColor: Colors.cardBorder, marginVertical: 4 },
  rsvp: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.sm },
  tabs: { flexDirection: 'row', gap: 6, padding: 4, borderRadius: Radius.pill, backgroundColor: Colors.card },
  tab: {
    flex: 1,
    flexDirection: 'row',
    gap: 4,
    height: 36,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabOn: { backgroundColor: Colors.pink },
  maskedTime: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    height: 26,
    borderRadius: Radius.pill,
    backgroundColor: Colors.chip,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(245,138,60,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245,138,60,0.35)',
  },
  member: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: 4 },
  bottom: { height: Spacing.xxl },
});
