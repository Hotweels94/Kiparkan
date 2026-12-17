import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Colors, Fonts, Radius } from '@/constants/theme';
import { Text } from './Text';

type Props = {
  label?: string;
  value?: string | null;
  placeholder: string;
  icon?: ReactNode;
  onPress: () => void;
  error?: string | null;
  /** Deuxième ligne sous la valeur (ex. code postal et ville). */
  detail?: string | null;
};

/** Champ qui ouvre un choix (adresse, date, heure) au lieu du clavier. Même look que TextField. */
export function SelectField({ label, value, placeholder, icon, onPress, error, detail }: Props) {
  return (
    <View style={styles.wrap}>
      {label ? (
        <Text variant="caption" secondary>
          {label}
        </Text>
      ) : null}
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label ? `${label} : ${value ?? placeholder}` : (value ?? placeholder)}
        style={({ pressed }) => [styles.field, error ? styles.fieldError : null, pressed && styles.pressed]}>
        {icon}
        <View style={styles.texts}>
          <Text style={[styles.value, !value && styles.placeholder]} numberOfLines={1}>
            {value || placeholder}
          </Text>
          {value && detail ? (
            <Text variant="caption" secondary numberOfLines={1}>
              {detail}
            </Text>
          ) : null}
        </View>
      </Pressable>
      {error ? (
        <Text variant="caption" color={Colors.danger}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6, flex: 1 },
  field: {
    minHeight: 56,
    borderRadius: Radius.md,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  fieldError: { borderColor: Colors.danger },
  pressed: { opacity: 0.85 },
  texts: { flex: 1, gap: 2 },
  value: { fontFamily: Fonts.medium, fontSize: 17 },
  placeholder: { color: Colors.textSecondary },
});
