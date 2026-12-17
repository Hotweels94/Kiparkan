import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Colors, Fonts, Radius } from '@/constants/theme';
import { Text } from './Text';

type Props = TextInputProps & { label?: string; error?: string | null };

export function TextField({ label, error, style, ...rest }: Props) {
  return (
    <View style={styles.wrap}>
      {label ? <Text variant="caption" secondary>{label}</Text> : null}
      <TextInput
        placeholderTextColor={Colors.textSecondary}
        selectionColor={Colors.pink}
        style={[styles.input, error ? styles.inputError : null, style]}
        {...rest}
      />
      {error ? (
        <Text variant="caption" color={Colors.danger}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  input: {
    height: 56,
    borderRadius: Radius.md,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    paddingHorizontal: 16,
    color: Colors.text,
    fontFamily: Fonts.medium,
    fontSize: 17,
  },
  inputError: { borderColor: Colors.danger },
});
