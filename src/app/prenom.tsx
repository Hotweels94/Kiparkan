import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AvatarPicker } from '@/components/AvatarPicker';
import { Kip } from '@/components/kip/Kip';
import { Button, Screen, Text, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

/** Prénom et photo (V2-E06) : prénom obligatoire, c'est ce que voient les amis ; photo facultative. */
export default function FirstNameScreen() {
  const { session, refreshProfile, signOut } = useAuth();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const value = name.trim();
    if (value.length < 1 || value.length > 40) {
      setError('Ton prénom doit faire entre 1 et 40 caractères.');
      return;
    }
    if (!session) return;
    setSaving(true);
    const { error: updateError } = await supabase.from('profiles').update({ first_name: value }).eq('id', session.user.id);
    if (updateError) {
      setSaving(false);
      setError("Impossible d'enregistrer ton prénom. Réessaie.");
      return;
    }
    await refreshProfile();
    setSaving(false);
  };

  return (
    <Screen>
      <View style={styles.top}>
        <Kip pose="hello" size={110} />
        <Text variant="title" style={styles.center}>
          Comment tes amis t&apos;appellent ?
        </Text>
        <Text secondary style={styles.center}>
          Ton prénom s&apos;affiche dans les rendez-vous et les invitations.
        </Text>
        <AvatarPicker size={72} showLabel />
      </View>
      <TextField
        placeholder="Ton prénom"
        autoCapitalize="words"
        autoComplete="given-name"
        textContentType="givenName"
        autoFocus
        maxLength={40}
        value={name}
        onChangeText={(text) => {
          setName(text);
          setError(null);
        }}
        error={error}
        onSubmitEditing={save}
        returnKeyType="done"
      />
      <Button label="C'est parti" onPress={save} loading={saving} disabled={!name.trim()} />
      <Button label="Se déconnecter" variant="ghost" onPress={signOut} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'center', gap: Spacing.md, paddingTop: Spacing.xxl },
  center: { textAlign: 'center' },
});
