import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewProps, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Spacing, TabBarSpace } from '@/constants/theme';

type Props = {
  children: ReactNode;
  /** Laisse la place à la barre du bas flottante. */
  withTabBar?: boolean;
  scroll?: boolean;
  contentStyle?: ViewStyle;
  /** Tirer pour rafraîchir (RefreshControl), seulement avec scroll. */
  refreshControl?: ScrollViewProps['refreshControl'];
};

/** Fond sombre avec la lueur bordeaux en haut, commun à tous les écrans. */
export function Screen({ children, withTabBar, scroll = true, contentStyle, refreshControl }: Props) {
  const padding = [styles.content, withTabBar && { paddingBottom: TabBarSpace }, contentStyle];
  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[Colors.backgroundGlow, Colors.backgroundGlowMid, Colors.background]}
        locations={[0, 0.45, 1]}
        style={styles.glow}
        pointerEvents="none"
      />
      <SafeAreaView style={styles.safe} edges={['top']}>
        {scroll ? (
          <ScrollView
            contentContainerStyle={padding}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            refreshControl={refreshControl}>
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.fill, ...padding]}>{children}</View>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 520 },
  safe: { flex: 1 },
  fill: { flex: 1 },
  content: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.lg, gap: Spacing.lg },
});
