import { StyleSheet, View } from 'react-native';

import { Avatar, Button, Card, Icon, Screen, Text } from '@/components/ui';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/lib/auth';

// Les lignes s'ouvriront sur leurs écrans au lot 8 (V2-E28).
const rows = ['Lieux favoris', 'Transport préféré', 'Abonnement', 'Notifications', 'Confidentialité'];

export default function ProfileScreen() {
  const { profile, session, signOut } = useAuth();
  return (
    <Screen withTabBar>
      <Text variant="title">Profil</Text>
      <View style={styles.identity}>
        <Avatar id={profile?.id} name={profile?.first_name} uri={profile?.avatar_url} size={64} />
        <View style={styles.names}>
          <Text variant="heading">{profile?.first_name}</Text>
          <Text variant="caption" secondary>
            {session?.user.email}
          </Text>
        </View>
      </View>
      <Card>
        {rows.map((label, index) => (
          <View key={label} style={[styles.row, index > 0 && styles.separator]}>
            <Text variant="bodyStrong" style={styles.label}>
              {label}
            </Text>
            <Icon name="chevron" size={18} color={Colors.textSecondary} />
          </View>
        ))}
      </Card>
      <Button label="Se déconnecter" variant="secondary" onPress={signOut} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  names: { flex: 1, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  separator: { borderTopWidth: 1, borderTopColor: Colors.cardBorder },
  label: { flex: 1 },
});
