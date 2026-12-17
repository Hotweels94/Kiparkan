import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Colors, Fonts, Radius } from '@/constants/theme';
import { Text } from './Text';

type Props = { label: string; tone?: 'neutral' | 'pink' | 'blue'; icon?: ReactNode };

export function Badge({ label, tone = 'neutral', icon }: Props) {
  const backgroundColor = tone === 'pink' ? Colors.pink : tone === 'blue' ? Colors.blue : Colors.chip;
  return (
    <View style={[styles.badge, { backgroundColor }]}>
      {icon}
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  label: { fontFamily: Fonts.extrabold, fontSize: 12 },
});
