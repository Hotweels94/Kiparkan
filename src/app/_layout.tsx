import {
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
  Outfit_800ExtraBold,
  Outfit_900Black,
  useFonts,
} from '@expo-google-fonts/outfit';
import { DarkTheme, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { OfflineBanner } from '@/components/OfflineBanner';
import { Colors } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/lib/auth';

SplashScreen.preventAutoHideAsync();

const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: Colors.background,
    card: Colors.card,
    primary: Colors.pink,
    text: Colors.text,
  },
};

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
    Outfit_800ExtraBold,
    Outfit_900Black,
  });

  if (!fontsLoaded && !fontError) return null;

  return (
    <ThemeProvider value={theme}>
      <AuthProvider>
        <StatusBar style="light" />
        <RootNavigator />
      </AuthProvider>
    </ThemeProvider>
  );
}

/**
 * Trois états : pas connecté (bienvenue, connexion), connecté sans prénom (écran prénom),
 * prêt (onglets). Expo Router redirige tout seul quand l'état change.
 */
function RootNavigator() {
  const { session, profile, loading } = useAuth();

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);

  if (loading) return null;

  const signedIn = !!session;
  const ready = signedIn && !!profile?.first_name;

  return (
    <View style={styles.root}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Colors.background } }}>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && !ready}>
          <Stack.Screen name="prenom" />
        </Stack.Protected>
        <Stack.Protected guard={ready}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="rdv/nouveau" options={{ presentation: 'modal' }} />
          <Stack.Screen name="rdv/[id]/index" />
          <Stack.Screen name="rdv/[id]/depart" options={{ presentation: 'modal' }} />
          <Stack.Screen name="rdv/[id]/pret" options={{ gestureEnabled: false }} />
          <Stack.Screen name="rdv/[id]/inviter" />
          <Stack.Screen name="rdv/[id]/file" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="autoriser-notifications" options={{ presentation: 'modal' }} />
          <Stack.Screen name="rejoindre" options={{ presentation: 'modal' }} />
        </Stack.Protected>
        <Stack.Screen name="r/[code]" />
      </Stack>
      <OfflineBanner />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
});
