import { EmptyState, Screen, Text } from '@/components/ui';

export default function HistoryScreen() {
  return (
    <Screen withTabBar>
      <Text variant="title">Historique</Text>
      <EmptyState
        title="Pas encore de rendez-vous passé"
        message="Tes rendez-vous arrivent ici après l'heure, avec qui était à l'heure."
      />
    </Screen>
  );
}
