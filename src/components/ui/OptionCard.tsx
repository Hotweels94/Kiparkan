import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Colors, Radius } from '@/constants/theme';
import { Icon } from './Icon';
import { Text } from './Text';

type Props = {
  title: string;
  subtitle?: string | null;
  icon: ReactNode;
  selected?: boolean;
  onPress: () => void;
  /** Contenu à droite (ex. « Modifier »). Par défaut : coche si sélectionné. */
  trailing?: ReactNode;
};

/** Grande ligne à choisir des écrans de création (V2-E09, E10) : icône, titre, sous-titre. */
export function OptionCard({ title, subtitle, icon, selected, onPress, trailing }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      style={({ pressed }) => [styles.card, selected && styles.selected, pressed && styles.pressed]}>
      <View style={[styles.icon, selected && styles.iconSelected]}>{icon}</View>
      <View style={styles.texts}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" secondary numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ?? (selected ? <Icon name="check" size={20} color={Colors.pink} /> : null)}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: Radius.md,
    backgroundColor: Colors.card,
    borderWidth: 1.5,
    borderColor: Colors.cardBorder,
  },
  selected: { borderColor: Colors.pink },
  pressed: { opacity: 0.85 },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.chip,
  },
  iconSelected: { backgroundColor: Colors.pink },
  texts: { flex: 1, gap: 2 },
});
