import { Pressable, StyleSheet } from 'react-native';

import { Colors } from '@/constants/theme';
import { Icon, type IconName } from './Icon';

type Props = { icon: IconName; onPress: () => void; accessibilityLabel: string };

/** Bouton rond 44 px (retour, fermer). */
export function IconButton({ icon, onPress, accessibilityLabel }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={6}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <Icon name={icon} size={20} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.chip,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
});
