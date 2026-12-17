import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Kip } from '@/components/kip/Kip';
import { Button, Card, Icon, Screen, Text, type IconName } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { registerForPush } from '@/lib/notifications';

const EXAMPLES: { icon: IconName; title: string; body: string }[] = [
  { icon: 'user', title: 'Tom a rejoint ton rendez-vous', body: 'Il y a 2 min' },
  { icon: 'bell', title: 'Pars dans 10 min', body: 'Pour arriver à 20 h 00 au Perchoir' },
  { icon: 'clock', title: "C'est l'heure, file !", body: '38 min de métro jusqu’au Perchoir' },
];

/**
 * Autorisation des notifications (V2-E14), avant la demande du système.
 * `?rdv=<id>` : ouvre ce rendez-vous ensuite (après la création). Sinon : retour à l'écran précédent.
 */
export default function NotificationsPermissionScreen() {
  const { rdv } = useLocalSearchParams<{ rdv?: string }>();
  const [asking, setAsking] = useState(false);

  const next = () => {
    if (rdv) router.replace({ pathname: '/rdv/[id]', params: { id: rdv } });
    else if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const allow = async () => {
    setAsking(true);
    await registerForPush({ ask: true });
    setAsking(false);
    next();
  };

  return (
    <Screen>
      <View style={styles.top}>
        <Kip pose="run" size={150} />
        <Text variant="title" style={styles.center}>
          Ne rate pas le moment de partir.
        </Text>
        <Text secondary style={styles.center}>
          Kiparkan te prévient seulement quand c&apos;est utile. Par exemple :
        </Text>
      </View>

      {EXAMPLES.map((example) => (
        <Card key={example.title}>
          <View style={styles.row}>
            <View style={styles.icon}>
              <Icon name={example.icon} size={20} />
            </View>
            <View style={styles.texts}>
              <Text variant="bodyStrong">{example.title}</Text>
              <Text variant="caption" secondary>
                {example.body}
              </Text>
            </View>
          </View>
        </Card>
      ))}

      <Button label="Activer les notifications" onPress={allow} loading={asking} />
      <Button label="Plus tard" variant="ghost" onPress={next} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'center', gap: Spacing.md, paddingTop: Spacing.lg },
  center: { textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  icon: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.pink,
  },
  texts: { flex: 1, gap: 2 },
});
