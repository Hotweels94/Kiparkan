import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Kip } from '@/components/kip/Kip';
import { Button, Screen, Text, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { parseInviteCode, pendingInvite } from '@/lib/pending-invite';

/** Porte « J'ai reçu une invitation » : coller le lien ou le code, puis se connecter. */
export default function InvitationScreen() {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  const next = async () => {
    const code = parseInviteCode(value);
    if (!code) {
      setError('Colle le lien reçu ou tape le code à 6 caractères.');
      return;
    }
    await pendingInvite.save(code);
    router.push('/connexion');
  };

  return (
    <Screen>
      <View style={styles.top}>
        <Kip pose="invite" size={140} />
        <Text variant="title" style={styles.center}>
          Tu as reçu une invitation ?
        </Text>
        <Text secondary style={styles.center}>
          Colle le lien que ton ami t&apos;a envoyé, ou tape le code du rendez-vous.
        </Text>
      </View>
      <TextField
        placeholder="kiparkan.app/r/K7P2QX ou K7P2QX"
        autoCapitalize="characters"
        autoCorrect={false}
        value={value}
        onChangeText={(text) => {
          setValue(text);
          setError(null);
        }}
        error={error}
        onSubmitEditing={next}
        returnKeyType="next"
      />
      <Button label="Continuer" onPress={next} disabled={!value.trim()} />
      <Button label="Retour" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'center', gap: Spacing.md, paddingTop: Spacing.xxl },
  center: { textAlign: 'center' },
});
