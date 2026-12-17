import { useNetInfo } from '@react-native-community/netinfo';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, Text } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';

/** Bandeau hors ligne (V2-E31) : l'app affiche les dernières infos gardées sur le téléphone. */
export function OfflineBanner() {
  const { isConnected } = useNetInfo();
  const insets = useSafeAreaInsets();
  if (isConnected !== false) return null;
  return (
    <View style={[styles.wrap, { top: insets.top + 6 }]} pointerEvents="none" accessibilityLiveRegion="polite">
      <View style={styles.banner}>
        <Icon name="offline" size={18} color={Colors.text} />
        <Text variant="caption" style={styles.text}>
          Pas de réseau · Kip affiche les dernières infos
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: Spacing.xl, right: Spacing.xl, alignItems: 'center' },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 10,
    borderRadius: Radius.pill,
    backgroundColor: '#3A2E31',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  text: { color: Colors.text },
});
