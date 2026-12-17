import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Colors, Fonts, Gradient, Radius } from '@/constants/theme';
import { Text } from './Text';

type Props = {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
  loading?: boolean;
};

export function Button({ label, onPress, variant = 'primary', disabled, loading }: Props) {
  const inactive = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [styles.base, pressed && styles.pressed, inactive && styles.disabled]}>
      {variant === 'primary' ? (
        <LinearGradient {...Gradient} style={[StyleSheet.absoluteFill, styles.round]} />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.round, variant === 'secondary' && styles.secondary]} />
      )}
      {loading ? (
        <ActivityIndicator color={Colors.text} />
      ) : (
        <Text style={styles.label} color={variant === 'ghost' ? Colors.textSecondary : Colors.text}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { height: 56, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  round: { borderRadius: Radius.pill },
  secondary: { backgroundColor: Colors.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  label: { fontFamily: Fonts.extrabold, fontSize: 17 },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.5 },
});
