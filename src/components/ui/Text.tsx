import { StyleSheet, Text as RNText, type TextProps } from 'react-native';

import { Colors, Fonts } from '@/constants/theme';

type Variant = 'hero' | 'title' | 'heading' | 'body' | 'bodyStrong' | 'caption' | 'overline';

type Props = TextProps & {
  variant?: Variant;
  color?: string;
  secondary?: boolean;
};

export function Text({ variant = 'body', color, secondary, style, ...rest }: Props) {
  return (
    <RNText
      style={[styles[variant], { color: color ?? (secondary ? Colors.textSecondary : Colors.text) }, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  hero: { fontFamily: Fonts.black, fontSize: 58, lineHeight: 60, letterSpacing: -1 },
  title: { fontFamily: Fonts.bold, fontSize: 30, lineHeight: 33, letterSpacing: -0.3 },
  heading: { fontFamily: Fonts.extrabold, fontSize: 22, lineHeight: 27 },
  body: { fontFamily: Fonts.regular, fontSize: 15, lineHeight: 21 },
  bodyStrong: { fontFamily: Fonts.extrabold, fontSize: 16, lineHeight: 21 },
  caption: { fontFamily: Fonts.regular, fontSize: 13, lineHeight: 19 },
  overline: { fontFamily: Fonts.extrabold, fontSize: 13, letterSpacing: 0.5, textTransform: 'uppercase' },
});
