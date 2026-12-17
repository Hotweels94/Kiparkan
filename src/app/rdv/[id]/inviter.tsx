import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, Share, StyleSheet, View } from 'react-native';

import { Kip } from '@/components/kip/Kip';
import { Avatar, Button, Card, Icon, IconButton, Screen, Text, type IconName } from '@/components/ui';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { formatDayLabel, formatShortDate, formatTime } from '@/lib/format';
import {
  fetchContacts,
  fetchMeetup,
  fetchTrips,
  inviteContact,
  inviteMessage,
  type Contact,
  type Meetup,
} from '@/lib/meetups';
import { getPushPermission } from '@/lib/notifications';

type Loaded = { meetup: Meetup | null; contacts: Contact[]; premium: boolean };

async function load(meetupId: string, userId: string | undefined): Promise<Loaded> {
  const [meetup, contacts, trips] = await Promise.all([
    fetchMeetup(meetupId),
    fetchContacts(meetupId).catch(() => []),
    fetchTrips(meetupId).catch(() => new Map()),
  ]);
  return { meetup, contacts, premium: !!(userId && trips.get(userId)?.unlocked) };
}

function whenLabel(meetup: Meetup) {
  const day = formatDayLabel(meetup.arriveAt);
  const relative = ['Ce soir', "Aujourd'hui", 'Demain'];
  return `${relative.includes(day) ? day.toLowerCase() : `le ${day}`} à ${formatTime(meetup.arriveAt)}`;
}

function ShareButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.shareButton, pressed && styles.pressed]}>
      <View style={styles.shareIcon}>
        <Icon name={icon} />
      </View>
      <Text variant="caption">{label}</Text>
    </Pressable>
  );
}

/** Inviter (V2-E13) : message prêt à envoyer, amis déjà sur Kiparkan, bandeau P2 en gratuit. */
export default function InviteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, profile } = useAuth();
  const userId = session?.user.id;
  const [data, setData] = useState<Loaded | null>(null);
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [adding, setAdding] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    load(id, userId)
      .catch((e) => {
        console.warn(e);
        return { meetup: null, contacts: [], premium: false };
      })
      .then((result) => {
        if (alive) setData(result);
      });
    return () => {
      alive = false;
    };
  }, [id, userId]);

  const finish = async () => {
    // Première fois : Kip explique pourquoi il veut envoyer des notifications (V2-E14).
    const permission = await getPushPermission();
    if (permission === 'undetermined') {
      router.replace({ pathname: '/autoriser-notifications', params: { rdv: id } });
    } else {
      router.replace({ pathname: '/rdv/[id]', params: { id } });
    }
  };

  if (!data) {
    return (
      <Screen scroll={false} contentStyle={styles.center}>
        <ActivityIndicator color={Colors.pink} />
      </Screen>
    );
  }

  const { meetup, contacts, premium } = data;
  if (!meetup) {
    return (
      <Screen scroll={false} contentStyle={styles.center}>
        <Text secondary>Ce rendez-vous est introuvable.</Text>
        <Button label="Retour à l'accueil" onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  const message = inviteMessage(meetup, profile?.first_name ?? '', whenLabel(meetup));
  const memberIds = new Set(meetup.members.map((m) => m.userId));

  const openOrShare = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      // App absente (WhatsApp pas installé…) : on passe par le menu de partage du téléphone.
      Share.share({ message }).catch((e) => console.warn(e));
    }
  };
  const whatsapp = () => openOrShare(`whatsapp://send?text=${encodeURIComponent(message)}`);
  const sms = () => openOrShare(`sms:${Platform.OS === 'ios' ? '&' : '?'}body=${encodeURIComponent(message)}`);
  const copy = async () => {
    await Clipboard.setStringAsync(message);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const more = () => Share.share({ message }).catch((e) => console.warn(e));

  const add = async (contact: Contact) => {
    setAdding(contact.userId);
    setError(null);
    try {
      await inviteContact(meetup.id, contact.userId);
      setAdded((prev) => new Set(prev).add(contact.userId));
    } catch (e) {
      console.warn(e);
      setError(`${contact.firstName} n'a pas pu être ajouté. Réessaie.`);
    } finally {
      setAdding(null);
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Text variant="title" style={styles.flex}>
          Invite ta bande
        </Text>
        <IconButton icon="close" onPress={finish} accessibilityLabel="Fermer" />
      </View>

      <View style={styles.kipRow}>
        <Kip pose="invite" size={90} />
        <Text secondary style={styles.flex}>
          Envoie le message à tes potes. Ils rejoignent le groupe avec le code{' '}
          <Text style={styles.inlineCode}>{meetup.inviteCode}</Text>.
        </Text>
      </View>

      <Card>
        <Text>{message}</Text>
      </Card>

      <View style={styles.shareRow}>
        <ShareButton icon="chat" label="WhatsApp" onPress={whatsapp} />
        <ShareButton icon="chat" label="SMS" onPress={sms} />
        <ShareButton icon={copied ? 'check' : 'copy'} label={copied ? 'Copié !' : 'Copier'} onPress={copy} />
        <ShareButton icon="share" label="Autres" onPress={more} />
      </View>

      {contacts.length > 0 ? (
        <>
          <Text variant="overline">Déjà sur Kiparkan</Text>
          <Card>
            {contacts.map((contact) => {
              const inGroup = memberIds.has(contact.userId) || added.has(contact.userId);
              const date = formatShortDate(contact.lastAt);
              return (
                <View key={contact.userId} style={styles.contact}>
                  <Avatar id={contact.userId} name={contact.firstName} uri={contact.avatarUrl} size={40} />
                  <View style={styles.flex}>
                    <Text variant="bodyStrong">{contact.firstName}</Text>
                    <Text variant="caption" secondary numberOfLines={1}>
                      Vu à {contact.lastTitle} du {date.day} {date.month.toLowerCase()}
                    </Text>
                  </View>
                  {inGroup ? (
                    <View style={[styles.addButton, styles.added]}>
                      <Icon name="check" size={16} color={Colors.success} />
                      <Text variant="caption" color={Colors.success}>
                        Ajouté
                      </Text>
                    </View>
                  ) : (
                    <Pressable
                      onPress={() => add(contact)}
                      disabled={adding === contact.userId}
                      accessibilityRole="button"
                      accessibilityLabel={`Ajouter ${contact.firstName}`}
                      style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
                      {adding === contact.userId ? (
                        <ActivityIndicator size="small" color={Colors.text} />
                      ) : (
                        <Text variant="caption">Ajouter</Text>
                      )}
                    </Pressable>
                  )}
                </View>
              );
            })}
            {error ? (
              <Text variant="caption" color={Colors.danger}>
                {error}
              </Text>
            ) : null}
          </Card>
        </>
      ) : null}

      {!premium ? (
        <View style={styles.banner}>
          <Icon name="lock" size={18} color={Colors.orange} />
          <Text variant="caption" style={styles.flex}>
            Version gratuite : tes amis ne verront pas leur heure de départ. Avec Kiparkan+, tu l&apos;offres à tout le
            groupe.
          </Text>
        </View>
      ) : null}

      <Button label="Terminer" onPress={finish} />
      <View style={styles.bottom} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', gap: Spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingTop: Spacing.sm },
  flex: { flex: 1 },
  kipRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  inlineCode: { fontFamily: Fonts.black, letterSpacing: 2 },
  shareRow: { flexDirection: 'row', justifyContent: 'space-between' },
  shareButton: { alignItems: 'center', gap: 6, flex: 1 },
  shareIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  pressed: { opacity: 0.8 },
  contact: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: 4 },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minWidth: 84,
    height: 34,
    paddingHorizontal: 12,
    borderRadius: Radius.pill,
    justifyContent: 'center',
    backgroundColor: Colors.pink,
  },
  added: { backgroundColor: 'transparent' },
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
  bottom: { height: Spacing.xxl },
});
