import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { PinPickerModal } from '@/components/map';
import { Icon, IconButton, Text, TextField } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { searchAddress, type AddressResult } from '@/lib/geocoding';

type Props = {
  visible: boolean;
  title: string;
  onClose: () => void;
  onSelect: (address: AddressResult) => void;
  /** Pour favoriser les adresses proches (position de l'utilisateur ou du rendez-vous). */
  near?: { latitude: number; longitude: number } | null;
};

const MIN_CHARS = 3;
/** L'épingle demande une vraie carte : pas sur le web. */
const CAN_PIN = Platform.OS !== 'web';
const DEBOUNCE_MS = 250;

/** Recherche d'adresse plein écran : on tape, on choisit une suggestion. */
export function AddressSearchModal({ visible, title, onClose, onSelect, near }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<AddressResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pinning, setPinning] = useState(false);

  useEffect(() => {
    const text = query.trim();
    if (text.length < MIN_CHARS) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        setResults(await searchAddress(text, { signal: controller.signal, near: near ?? undefined }));
      } catch (e) {
        if (!controller.signal.aborted) {
          setError("Impossible de chercher l'adresse pour l'instant. Vérifie ta connexion.");
          console.warn(e);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, near]);

  const onChangeText = (text: string) => {
    setQuery(text);
    if (text.trim().length < MIN_CHARS) {
      setResults([]);
      setError(null);
      setLoading(false);
    }
  };

  const close = () => {
    setQuery('');
    setResults([]);
    setError(null);
    onClose();
  };

  const choose = (address: AddressResult) => {
    onSelect(address);
    close();
  };

  const tooShort = query.trim().length < MIN_CHARS;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
          <View style={styles.header}>
            <Text variant="heading" style={styles.title}>
              {title}
            </Text>
            <IconButton icon="close" onPress={close} accessibilityLabel="Fermer" />
          </View>
          <TextField
            value={query}
            onChangeText={onChangeText}
            placeholder="Rue, ville, code postal…"
            autoFocus
            autoCorrect={false}
            returnKeyType="search"
            accessibilityLabel="Adresse"
          />
          {loading ? <ActivityIndicator color={Colors.pink} style={styles.loader} /> : null}
          {error ? (
            <Text secondary style={styles.message}>
              {error}
            </Text>
          ) : null}
          {!loading && !error && !tooShort && results.length === 0 ? (
            <Text secondary style={styles.message}>
              Aucune adresse trouvée. Essaie avec le numéro, la rue et la ville.
            </Text>
          ) : null}
          {tooShort ? (
            <Text secondary style={styles.message}>
              Tape au moins {MIN_CHARS} lettres. Kip cherche dans toute la France.
            </Text>
          ) : null}
          <FlatList
            data={tooShort ? [] : results}
            ListFooterComponent={
              CAN_PIN && !tooShort && !loading ? (
                <Pressable
                  onPress={() => setPinning(true)}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.pinRow, pressed && styles.pressed]}>
                  <Text variant="bodyStrong">Tu ne trouves pas ?</Text>
                  <Text variant="caption" secondary>
                    Pose une épingle directement sur la carte.
                  </Text>
                </Pressable>
              ) : undefined
            }
            keyExtractor={(item) => item.id}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => choose(item)}
                accessibilityRole="button"
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
                <Icon name="pin" size={20} color={Colors.orange} />
                <View style={styles.rowTexts}>
                  <Text variant="bodyStrong" numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text variant="caption" secondary numberOfLines={1}>
                    {item.city}
                  </Text>
                </View>
              </Pressable>
            )}
          />
        </SafeAreaView>
        <PinPickerModal visible={pinning} near={near} onClose={() => setPinning(false)} onSelect={choose} />
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background, paddingHorizontal: Spacing.xl, gap: Spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: Spacing.lg },
  title: { flex: 1 },
  loader: { marginTop: Spacing.sm },
  message: { textAlign: 'center', marginTop: Spacing.sm },
  list: { gap: Spacing.sm, paddingBottom: Spacing.xxl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: Radius.md,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  pressed: { opacity: 0.8 },
  pinRow: {
    gap: 2,
    padding: 14,
    marginTop: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.cardBorder,
    alignItems: 'center',
  },
  rowTexts: { flex: 1, gap: 2 },
});
