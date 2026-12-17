import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Screen, Text, TextField } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { supabase } from '@/lib/supabase';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Connexion (V2-E05) : e-mail, puis code à 6 chiffres. Apple et Google arrivent ensuite. */
export default function SignInScreen() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const send = async () => {
    const value = email.trim().toLowerCase();
    if (!emailPattern.test(value)) {
      setError('Cette adresse e-mail ne semble pas valide.');
      return;
    }
    setSending(true);
    const { error: otpError } = await supabase.auth.signInWithOtp({ email: value, options: { shouldCreateUser: true } });
    setSending(false);
    if (otpError) {
      setError(
        otpError.status === 429
          ? 'Trop de demandes. Attends une minute avant de réessayer.'
          : "Impossible d'envoyer le code. Vérifie ta connexion et réessaie.",
      );
      return;
    }
    router.push({ pathname: '/code', params: { email: value } });
  };

  return (
    <Screen>
      <View style={styles.top}>
        <Text variant="title">Ton e-mail</Text>
        <Text secondary>On t&apos;envoie un code à 6 chiffres pour te connecter, sans mot de passe.</Text>
      </View>
      <TextField
        placeholder="toi@exemple.fr"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        autoCorrect={false}
        autoFocus
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          setError(null);
        }}
        error={error}
        onSubmitEditing={send}
        returnKeyType="send"
      />
      <Button label="Recevoir mon code" onPress={send} loading={sending} disabled={!email.trim()} />
      <Button label="Retour" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { gap: Spacing.sm, paddingTop: Spacing.xxl },
});
