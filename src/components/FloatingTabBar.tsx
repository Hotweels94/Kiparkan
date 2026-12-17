import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/ui';
import { Colors, Gradient } from '@/constants/theme';

const icons: Record<string, { icon: IconName; label: string }> = {
  index: { icon: 'home', label: 'Accueil' },
  historique: { icon: 'history', label: 'Historique' },
  alertes: { icon: 'bell', label: 'Alertes' },
  profil: { icon: 'user', label: 'Profil' },
};

/** Barre du bas flottante en pilule : Accueil, Historique, +, Alertes, Profil. */
export function FloatingTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const tabs = state.routes.map((route, index) => {
    const item = icons[route.name];
    if (!item) return null;
    const focused = state.index === index;
    const onPress = () => {
      const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (!focused && !event.defaultPrevented) navigateToTab(route.key);
    };
    return (
      <Pressable
        key={route.key}
        onPress={onPress}
        accessibilityRole="tab"
        accessibilityLabel={item.label}
        accessibilityState={{ selected: focused }}
        style={styles.item}>
        {focused ? <LinearGradient {...Gradient} style={[StyleSheet.absoluteFill, styles.round]} /> : null}
        <Icon name={item.icon} color={focused ? Colors.text : Colors.textSecondary} />
      </Pressable>
    );
  });

  const plus = (
    <Pressable
      key="plus"
      onPress={() => router.push('/rdv/nouveau')}
      accessibilityRole="button"
      accessibilityLabel="Nouveau rendez-vous"
      style={[styles.item, styles.plus]}>
      <Icon name="plus" size={24} strokeWidth={2.6} />
    </Pressable>
  );

  // Le « + » se place au milieu, entre Historique et Alertes.
  const items = [...tabs.slice(0, 2), plus, ...tabs.slice(2)];

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>
      <View style={styles.bar}>{items}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  bar: {
    flexDirection: 'row',
    gap: 6,
    padding: 6,
    borderRadius: 999,
    backgroundColor: Colors.tabBar,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 14 },
    elevation: 12,
  },
  item: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  round: { borderRadius: 26 },
  plus: { backgroundColor: Colors.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
});
