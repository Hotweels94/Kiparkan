import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Kip } from '@/components/kip/Kip';
import { Badge, Button, Card, EmptyState, Icon, IconButton, Screen, Text, TextField } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { formatDayLabel, formatTime } from '@/lib/format';
import { fetchMeetup, joinMeetup, previewInvite, type InvitePreview, type JoinError } from '@/lib/meetups';
import { getPushPermission } from '@/lib/notifications';
import { parseInviteCode } from '@/lib/pending-invite';

const JOIN_ERRORS: Record<JoinError | 'expired', string> = {
  invite_not_found: 'Ce code ne correspond à aucun rendez-vous. Vérifie-le avec ton ami.',
  invite_expired: 'Ce rendez-vous est annulé ou déjà passé.',
  expired: 'Ce rendez-vous est annulé ou déjà passé.',
  meetup_full: 'Le groupe est complet (30 personnes maximum).',
  unknown: "Impossible de rejoindre le rendez-vous pour l'instant. Vérifie ta connexion et réessaie.",
};

type LookupResult =
  | { preview: InvitePreview; expired: boolean }
  | { alreadyMemberOf: string }
  | { error: string };

/** Cherche le rendez-vous du code. Si on est déjà dans le groupe, on l'ouvre directement. */
async function lookup(code: string): Promise<LookupResult> {
  try {
    const preview = await previewInvite(code);
    if (!preview) return { error: JOIN_ERRORS.invite_not_found };
    const already = await fetchMeetup(preview.id).catch(() => null);
    if (already) return { alreadyMemberOf: preview.id };
    return { preview, expired: preview.status !== 'scheduled' || preview.arriveAt.getTime() < Date.now() };
  } catch (e) {
    console.warn(e);
    return { error: JOIN_ERRORS.unknown };
  }
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Invitation (V2-E22 à E24) : on entre le code, on voit le rendez-vous, on rejoint le groupe. */
export default function JoinScreen() {
  const params = useLocalSearchParams<{ code?: string }>();
  const [input, setInput] = useState(params.code ?? '');
  const initialCode = params.code ? parseInviteCode(params.code) : null;
  const [code, setCode] = useState<string | null>(initialCode);
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [loading, setLoading] = useState(!!code);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);

  const apply = useCallback((result: LookupResult) => {
    setLoading(false);
    if ('alreadyMemberOf' in result) {
      router.replace({ pathname: '/rdv/[id]', params: { id: result.alreadyMemberOf } });
      return;
    }
    if ('error' in result) {
      setError(result.error);
      setPreview(null);
      return;
    }
    setExpired(result.expired);
    setPreview(result.preview);
  }, []);

  // Code reçu par le lien ou repris après la connexion.
  useEffect(() => {
    if (initialCode) lookup(initialCode).then(apply);
  }, [initialCode, apply]);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const submitCode = () => {
    const parsed = parseInviteCode(input);
    if (!parsed) {
      setError('Colle le lien reçu ou tape le code à 6 caractères.');
      return;
    }
    setCode(parsed);
    setLoading(true);
    setError(null);
    lookup(parsed).then(apply);
  };

  const join = async () => {
    if (!code) return;
    setJoining(true);
    setError(null);
    const result = await joinMeetup(code);
    if ('id' in result) {
      router.replace({ pathname: '/rdv/[id]', params: { id: result.id, rejoint: '1' } });
      // Première réponse : Kip explique pourquoi il veut envoyer des notifications (V2-E14).
      if ((await getPushPermission()) === 'undetermined') router.push('/autoriser-notifications');
      return;
    }
    if (result.error === 'invite_expired') {
      setExpired(true);
      setJoining(false);
      return;
    }
    setError(JOIN_ERRORS[result.error]);
    setJoining(false);
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Text variant="title" style={styles.title}>
          Invitation
        </Text>
        <IconButton icon="close" onPress={close} accessibilityLabel="Fermer" />
      </View>

      {loading ? (
        <ActivityIndicator color={Colors.pink} style={styles.loader} />
      ) : preview && expired ? (
        // Lien expiré (V2-E29) : RDV annulé ou passé.
        <EmptyState
          pose="late"
          title="Oups, ce lien a expiré."
          message={`« ${preview.title} » a été annulé ou il est déjà passé. Demande un nouveau lien à ${preview.organizerFirstName}.`}
          actionLabel="Retour à l'accueil"
          onAction={() => router.replace('/')}
          secondaryLabel="J'ai un autre code"
          onSecondary={() => {
            setPreview(null);
            setExpired(false);
            setInput('');
          }}
        />
      ) : preview ? (
        <>
          <View style={styles.hello}>
            <Kip pose="hello" size={120} />
            <Text variant="heading" style={styles.center}>
              {preview.organizerFirstName} t&apos;invite !
            </Text>
          </View>
          <Card>
            <Badge
              tone="blue"
              icon={<Icon name="clock" size={14} strokeWidth={2.2} />}
              label={`${capitalize(formatDayLabel(preview.arriveAt))} · arrivée ${formatTime(preview.arriveAt)}`}
            />
            <Text variant="title">{preview.title}</Text>
            <View style={styles.place}>
              <Icon name="pin" size={18} color={Colors.orange} />
              <View style={styles.placeTexts}>
                {preview.placeName ? <Text variant="bodyStrong">{preview.placeName}</Text> : null}
                <Text variant="caption" secondary>
                  {preview.address}
                </Text>
              </View>
            </View>
            <Text variant="caption" secondary>
              {preview.goingCount} {preview.goingCount > 1 ? 'personnes viennent' : 'personne vient'} déjà
            </Text>
          </Card>
          {error ? (
            <Text variant="caption" color={Colors.danger}>
              {error}
            </Text>
          ) : null}
          <Button label="Je viens !" onPress={join} loading={joining} />
          <Button label="Pas cette fois" variant="ghost" onPress={close} />
        </>
      ) : (
        <>
          <View style={styles.hello}>
            <Kip pose="invite" size={120} />
            <Text secondary style={styles.center}>
              Colle le lien que ton ami t&apos;a envoyé, ou tape le code du rendez-vous.
            </Text>
          </View>
          <TextField
            placeholder="K7P2QX"
            autoCapitalize="characters"
            autoCorrect={false}
            value={input}
            onChangeText={(text) => {
              setInput(text);
              setError(null);
            }}
            error={error}
            onSubmitEditing={submitCode}
            returnKeyType="go"
          />
          <Button label="Voir le rendez-vous" onPress={submitCode} disabled={!input.trim()} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  title: { flex: 1 },
  loader: { marginTop: 40 },
  hello: { alignItems: 'center', gap: Spacing.md },
  center: { textAlign: 'center' },
  place: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  placeTexts: { flex: 1, gap: 2 },
});
