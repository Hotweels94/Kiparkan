import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Screen, Text, TextField } from '@/components/ui';
import { Fonts, Spacing } from '@/constants/theme';
import { supabase } from '@/lib/supabase';

const CODE_LENGTH = 6;
const RESEND_SECONDS = 60;

/** Saisie du code reçu par e-mail. Une fois vérifié, la navigation bascule toute seule. */
export default function CodeScreen() {
  const { email } = useLocalSearchParams<{ email: string }>();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [wait, setWait] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const verify = async (token: string) => {
    if (!email) return;
    setChecking(true);
    const { error: verifyError } = await supabase.auth.verifyOtp({ email, token, type: 'email' });
    setChecking(false);
    if (verifyError) {
      setError('Code incorrect ou expiré. Vérifie-le ou demande un nouveau code.');
      setCode('');
    }
  };

  const resend = async () => {
    if (!email) return;
    setWait(RESEND_SECONDS);
    setError(null);
    const { error: otpError } = await supabase.auth.signInWithOtp({ email });
    if (otpError) setError("Impossible d'envoyer un nouveau code pour l'instant.");
  };

  return (
    <Screen>
      <View style={styles.top}>
        <Text variant="title">Ton code</Text>
        <Text secondary>
          Envoyé à {email}. Regarde aussi dans les spams.
        </Text>
      </View>
      <TextField
        value={code}
        onChangeText={(text) => {
          const digits = text.replace(/\D/g, '').slice(0, CODE_LENGTH);
          setCode(digits);
          setError(null);
          if (digits.length === CODE_LENGTH) verify(digits);
        }}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        autoFocus
        maxLength={CODE_LENGTH}
        placeholder="000000"
        style={styles.code}
        error={error}
        editable={!checking}
      />
      <Button label="Valider" onPress={() => verify(code)} loading={checking} disabled={code.length !== CODE_LENGTH} />
      <Button
        label={wait > 0 ? `Renvoyer un code (${wait} s)` : 'Renvoyer un code'}
        variant="ghost"
        onPress={resend}
        disabled={wait > 0}
      />
      <Button label="Changer d'e-mail" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { gap: Spacing.sm, paddingTop: Spacing.xxl },
  code: { textAlign: 'center', fontFamily: Fonts.extrabold, fontSize: 28, letterSpacing: 10 },
});
