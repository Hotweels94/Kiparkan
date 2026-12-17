import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Linking, RefreshControl, StyleSheet, View } from 'react-native';

import { Button, Card, EmptyState, Icon, Screen, Text, type IconName } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { formatTime } from '@/lib/format';
import {
  fetchMyNotifications,
  getPushPermission,
  markNotificationsRead,
  registerForPush,
  type AppNotification,
  type PushPermission,
} from '@/lib/notifications';

const KIND_ICON: Record<string, IconName> = {
  response: 'user',
  changed: 'calendar',
  cancelled: 'close',
  depart_soon: 'clock',
  depart_now: 'locate',
};

function whenLabel(date: Date) {
  const today = new Date();
  const sameDay = date.toDateString() === today.toDateString();
  if (sameDay) return formatTime(date);
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(date);
}

/** Alertes (V2-E25) : réponses des amis, RDV modifiés ou annulés, rappels de départ. */
export default function AlertsScreen() {
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [permission, setPermission] = useState<PushPermission | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    try {
      const [list, perm] = await Promise.all([fetchMyNotifications(), getPushPermission()]);
      setItems(list);
      setPermission(perm);
      setError(false);
      // Ouvrir l'onglet vaut lecture.
      markNotificationsRead(list.filter((n) => !n.readAt).map((n) => n.id));
    } catch (e) {
      console.warn(e);
      setError(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const enable = async () => {
    if (permission === 'denied') {
      Linking.openSettings();
      return;
    }
    setPermission(await registerForPush({ ask: true }));
  };

  return (
    <Screen
      withTabBar
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={Colors.pink} />}>
      <Text variant="title">Alertes</Text>

      {permission === 'denied' || permission === 'undetermined' ? (
        <Card>
          <Text variant="bodyStrong">Les notifications sont coupées</Text>
          <Text variant="caption" secondary>
            Sans elles, Kip ne peut pas te dire quand partir ni qui vient.
          </Text>
          <Button
            label={permission === 'denied' ? 'Ouvrir les réglages' : 'Activer les notifications'}
            variant="secondary"
            onPress={enable}
          />
        </Card>
      ) : null}

      {items === null && !error ? (
        <ActivityIndicator color={Colors.pink} style={styles.loader} />
      ) : error && !items ? (
        <EmptyState
          pose="offline"
          title="Pas de connexion"
          message="Kip n'arrive pas à charger tes alertes. Vérifie ta connexion."
          actionLabel="Réessayer"
          onAction={load}
        />
      ) : !items || items.length === 0 ? (
        <EmptyState
          title="Rien de neuf"
          message="Les réponses de tes amis et tes rappels de départ s'afficheront ici."
        />
      ) : (
        items.map((n) => (
          <Card
            key={n.id}
            compact
            onPress={n.meetupId ? () => router.push({ pathname: '/rdv/[id]', params: { id: n.meetupId! } }) : undefined}>
            <View style={styles.row}>
              <View style={[styles.icon, !n.readAt && styles.iconUnread]}>
                <Icon name={KIND_ICON[n.kind] ?? 'bell'} size={18} />
              </View>
              <View style={styles.texts}>
                <Text variant="bodyStrong">{n.title}</Text>
                {n.body ? (
                  <Text variant="caption" secondary>
                    {n.body}
                  </Text>
                ) : null}
              </View>
              <Text variant="caption" secondary>
                {whenLabel(n.sentAt)}
              </Text>
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: 40 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.chip,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconUnread: { backgroundColor: Colors.pink },
  texts: { flex: 1, gap: 2 },
});
