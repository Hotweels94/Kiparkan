import { EmptyState, Screen, Text } from '@/components/ui';

export default function AlertsScreen() {
  return (
    <Screen withTabBar>
      <Text variant="title">Alertes</Text>
      <EmptyState
        title="Rien de neuf"
        message="Les réponses de tes amis et tes rappels de départ s'afficheront ici."
      />
    </Screen>
  );
}
