import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useEffect } from 'react';

import { FloatingTabBar } from '@/components/FloatingTabBar';
import { Colors } from '@/constants/theme';
import { pendingInvite } from '@/lib/pending-invite';

export default function TabsLayout() {
  // Code d'invitation saisi avant la connexion : on l'ouvre dès que le compte est prêt.
  useEffect(() => {
    pendingInvite.get().then((code) => {
      if (!code) return;
      pendingInvite.clear();
      router.push({ pathname: '/rejoindre', params: { code } });
    });
  }, []);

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
