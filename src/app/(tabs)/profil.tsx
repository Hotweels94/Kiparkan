import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

import { AvatarPicker } from '@/components/AvatarPicker';
import { AddressSearchModal } from '@/components/forms/AddressSearchModal';
import { Button, Card, Chip, Icon, Screen, Text, TextField } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import type { AddressResult } from '@/lib/geocoding';
import { getPushPermission, registerForPush, type PushPermission } from '@/lib/notifications';
import { fetchMyPlaces, saveMyPlace, type SavedPlace } from '@/lib/places';
import { deleteMyAccount, updateMyProfile } from '@/lib/profile';
import { TRANSPORT_MODES } from '@/lib/transport';

const MARGINS = [0, 5, 10, 15];

/** « Membre depuis décembre 2026 » */
function memberSince(createdAt: string | undefined) {
  if (!createdAt) return '';
  return `Membre depuis ${new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(new Date(createdAt))}`;
}
const REMINDERS = [0, 5, 10, 15, 30];

/** Profil (V2-E28) : prénom, lieux, réglages des trajets et des rappels, compte. */
export default function ProfileScreen() {
  const { profile, session, signOut, refreshProfile } = useAuth();
  const [editingName, setEditingName] = useState(false);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [places, setPlaces] = useState<SavedPlace[]>([]);
  const [searchFor, setSearchFor] = useState<'home' | 'work' | null>(null);
  const [permission, setPermission] = useState<PushPermission | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      fetchMyPlaces()
        .then(setPlaces)
        .catch((e) => console.warn(e));
      getPushPermission().then(setPermission);
    }, []),
  );

  const save = async (values: Parameters<typeof updateMyProfile>[0]) => {
    setError(null);
    try {
      await updateMyProfile(values);
      await refreshProfile();
    } catch (e) {
      console.warn(e);
      setError("Ce réglage n'a pas pu être enregistré. Vérifie ta connexion.");
    }
  };

  const saveName = async () => {
    const value = name.trim();
    if (value.length < 1 || value.length > 40) {
      setNameError('Ton prénom doit faire entre 1 et 40 caractères.');
      return;
    }
    await save({ first_name: value });
    setEditingName(false);
  };

  const onPlacePicked = async (address: AddressResult) => {
    if (!searchFor) return;
    const kind = searchFor;
    try {
      await saveMyPlace(kind, address, places.find((p) => p.kind === kind)?.id);
      setPlaces(await fetchMyPlaces());
    } catch (e) {
      console.warn(e);
      setError("L'adresse n'a pas pu être enregistrée.");
    }
  };

  const notifications = async () => {
    if (permission === 'denied' || permission === 'granted') {
      Linking.openSettings();
      return;
    }
    setPermission(await registerForPush({ ask: true }));
  };

  const doDelete = async () => {
    try {
      await deleteMyAccount();
      await signOut();
    } catch (e) {
      console.warn(e);
      Alert.alert('Oups', "Ton compte n'a pas pu être supprimé. Réessaie.");
    }
  };

  const confirmDelete = () => {
    const message =
      "Ton profil, tes lieux et tes participations seront supprimés. Les rendez-vous que tu organises seront supprimés pour tout le groupe. C'est définitif.";
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(`Supprimer ton compte ? ${message}`)) doDelete();
      return;
    }
    Alert.alert('Supprimer ton compte ?', message, [
      { text: 'Garder mon compte', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: doDelete },
    ]);
  };

  const placeRow = (kind: 'home' | 'work') => {
    const place = places.find((p) => p.kind === kind);
    return (
      <Pressable
        key={kind}
        onPress={() => setSearchFor(kind)}
        accessibilityRole="button"
        style={[styles.row, kind === 'work' && styles.separator]}>
        <Icon name={kind === 'home' ? 'home' : 'work'} size={20} color={Colors.orange} />
        <View style={styles.rowTexts}>
          <Text variant="bodyStrong">{kind === 'home' ? 'Maison' : 'Travail'}</Text>
          <Text variant="caption" secondary numberOfLines={1}>
            {place ? place.address : 'Ajouter une adresse'}
          </Text>
        </View>
        <Icon name="chevron" size={18} color={Colors.textSecondary} />
      </Pressable>
    );
  };

  const permissionLabel: Record<PushPermission, string> = {
    granted: 'Activées',
    denied: 'Coupées, à réactiver dans les réglages',
    undetermined: 'Pas encore activées',
    unavailable: 'Indisponibles sur cet appareil',
  };

  return (
    <Screen withTabBar>
      <Text variant="title">Profil</Text>

      <View style={styles.identity}>
        <AvatarPicker size={64} />
        <View style={styles.rowTexts}>
          <Text variant="heading">{profile?.first_name}</Text>
          <Text variant="caption" secondary>
            {memberSince(profile?.created_at)}
          </Text>
          <Text variant="caption" secondary>
            {session?.user.email}
          </Text>
        </View>
        {!editingName ? (
          <Pressable
            onPress={() => {
              setName(profile?.first_name ?? '');
              setNameError(null);
              setEditingName(true);
            }}
            accessibilityRole="button"
            hitSlop={8}>
            <Text variant="caption" color={Colors.pink}>
              Modifier
            </Text>
          </Pressable>
        ) : null}
      </View>
      {editingName ? (
        <View style={styles.section}>
          <TextField
            value={name}
            onChangeText={(text) => {
              setName(text);
              setNameError(null);
            }}
            placeholder="Ton prénom"
            autoCapitalize="words"
            maxLength={40}
            autoFocus
            error={nameError}
            onSubmitEditing={saveName}
            returnKeyType="done"
          />
          <View style={styles.buttons}>
            <View style={styles.flex}>
              <Button label="Annuler" variant="ghost" onPress={() => setEditingName(false)} />
            </View>
            <View style={styles.flex}>
              <Button label="Enregistrer" onPress={saveName} />
            </View>
          </View>
        </View>
      ) : null}

      {error ? (
        <Text variant="caption" color={Colors.danger}>
          {error}
        </Text>
      ) : null}

      <Text variant="overline">Mes lieux</Text>
      <Card>{(['home', 'work'] as const).map(placeRow)}</Card>

      <Text variant="overline">Mes trajets</Text>
      <Card>
        <Text variant="caption" secondary>
          Transport préféré
        </Text>
        <View style={styles.chips}>
          {TRANSPORT_MODES.map((t) => (
            <Chip
              key={t.mode}
              label={t.label}
              selected={profile?.preferred_transport === t.mode}
              onPress={() => save({ preferred_transport: t.mode })}
              icon={<Icon name={t.icon} size={16} />}
            />
          ))}
        </View>
        <Text variant="caption" secondary style={styles.label}>
          Marge d&apos;avance (ajoutée au trajet)
        </Text>
        <View style={styles.chips}>
          {MARGINS.map((m) => (
            <Chip
              key={m}
              label={m === 0 ? 'Aucune' : `${m} min`}
              selected={profile?.margin_minutes === m}
              onPress={() => save({ margin_minutes: m })}
            />
          ))}
        </View>
        <Text variant="caption" secondary style={styles.label}>
          Rappel avant le départ
        </Text>
        <View style={styles.chips}>
          {REMINDERS.map((m) => (
            <Chip
              key={m}
              label={m === 0 ? 'Pas de rappel' : `${m} min`}
              selected={profile?.reminder_minutes === m}
              onPress={() => save({ reminder_minutes: m })}
            />
          ))}
        </View>
      </Card>

      <Text variant="overline">Application</Text>
      <Card>
        <Pressable onPress={notifications} accessibilityRole="button" style={styles.row}>
          <Icon name="bell" size={20} color={Colors.orange} />
          <View style={styles.rowTexts}>
            <Text variant="bodyStrong">Notifications</Text>
            <Text variant="caption" secondary>
              {permission ? permissionLabel[permission] : '…'}
            </Text>
          </View>
          <Icon name="chevron" size={18} color={Colors.textSecondary} />
        </Pressable>
        <View style={[styles.row, styles.separator]}>
          <Icon name="user" size={20} color={Colors.orange} />
          <View style={styles.rowTexts}>
            <Text variant="bodyStrong">Abonnement</Text>
            <Text variant="caption" secondary>
              Kiparkan+ arrive bientôt
            </Text>
          </View>
        </View>
        <View style={[styles.row, styles.separator]}>
          <Icon name="locate" size={20} color={Colors.orange} />
          <View style={styles.rowTexts}>
            <Text variant="bodyStrong">Confidentialité</Text>
            <Text variant="caption" secondary>
              Ta position sert seulement de point de départ au calcul. Elle n&apos;est jamais partagée.
            </Text>
          </View>
        </View>
      </Card>

      <Button label="Se déconnecter" variant="secondary" onPress={signOut} />
      <Button label="Supprimer mon compte" variant="ghost" onPress={confirmDelete} />

      <AddressSearchModal
        visible={searchFor !== null}
        title={searchFor === 'work' ? 'Ton adresse Travail' : 'Ton adresse Maison'}
        onClose={() => setSearchFor(null)}
        onSelect={onPlacePicked}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  section: { gap: Spacing.md },
  buttons: { flexDirection: 'row', gap: Spacing.md },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: 10 },
  rowTexts: { flex: 1, gap: 2 },
  separator: { borderTopWidth: 1, borderTopColor: Colors.cardBorder },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  label: { marginTop: Spacing.sm },
});
