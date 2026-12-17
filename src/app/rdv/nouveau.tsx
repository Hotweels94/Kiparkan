import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Kip } from '@/components/kip/Kip';
import { Button, Screen, Text } from '@/components/ui';

/** Création de RDV (V2-E07 à E10) : formulaire au lot 3. */
export default function NewMeetupScreen() {
  return (
    <Screen>
      <View style={styles.center}>
        <Kip pose="hello" size={170} />
        <Text variant="title" style={styles.text}>
          Nouveau rendez-vous
        </Text>
        <Text secondary style={styles.text}>
          Le formulaire arrive au lot 3 : lieu, heure d&apos;arrivée, ton départ et ton transport.
        </Text>
      </View>
      <Button label="Fermer" variant="secondary" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: 12, paddingVertical: 40 },
  text: { textAlign: 'center' },
});
