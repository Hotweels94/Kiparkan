import type { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { Colors, Fonts, Radius } from '@/constants/theme';
import { Text } from './Text';

type Props = { label: string; selected?: boolean; onPress?: () => void; icon?: ReactNode };

/** Pastille à choisir (départ, transport). Sélectionnée : rose plein. */
export function Chip({ label, selected, onPress, icon }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [styles.chip, selected && styles.selected, pressed && styles.pressed]}>
      {icon}
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  selected: { backgroundColor: Colors.pink, borderColor: Colors.pink },
  pressed: { opacity: 0.8 },
  label: { fontFamily: Fonts.bold, fontSize: 14 },
});
