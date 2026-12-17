import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useEffect } from 'react';

import { FloatingTabBar } from '@/components/FloatingTabBar';
import { Colors } from '@/constants/theme';
import { registerForPush } from '@/lib/notifications';
import { pendingInvite } from '@/lib/pending-invite';

/** Notifications déjà ouvertes, pour ne pas rouvrir le RDV à chaque retour sur les onglets. */
const handledResponses = new Set<string>();

export default function TabsLayout() {
  // Code d'invitation saisi avant la connexion : on l'ouvre dès que le compte est prêt.
  useEffect(() => {
    pendingInvite.get().then((code) => {
      if (!code) return;
      pendingInvite.clear();
      router.push({ pathname: '/rejoindre', params: { code } });
    });
    // Jeton de notification à jour, sans redemander l'autorisation.
    registerForPush({ ask: false });
  }, []);

  // Toucher une notification ouvre le rendez-vous concerné (y compris au lancement de l'app).
  const lastResponse = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!lastResponse || lastResponse.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const { identifier, content } = lastResponse.notification.request;
    if (handledResponses.has(identifier)) return;
    handledResponses.add(identifier);
    const meetupId = content.data?.meetup_id;
    if (typeof meetupId === 'string') router.push({ pathname: '/rdv/[id]', params: { id: meetupId } });
  }, [lastResponse]);

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: Colors.background } }}>
      <Tabs.Screen name="index" options={{ title: 'Accueil' }} />
      <Tabs.Screen name="historique" options={{ title: 'Historique' }} />
      <Tabs.Screen name="alertes" options={{ title: 'Alertes' }} />
      <Tabs.Screen name="profil" options={{ title: 'Profil' }} />
    </Tabs>
  );
}
