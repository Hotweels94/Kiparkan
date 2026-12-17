import { StyleSheet, View } from 'react-native';

import { Kip } from '@/components/kip/Kip';
import { Spacing } from '@/constants/theme';
import { Button } from './Button';
import { Text } from './Text';

type Props = { title: string; message?: string; actionLabel?: string; onAction?: () => void };

export function EmptyState({ title, message, actionLabel, onAction }: Props) {
  return (
    <View style={styles.root}>
      <Kip size={150} />
      <Text variant="heading" style={styles.center}>
        {title}
      </Text>
      {message ? (
        <Text secondary style={styles.center}>
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <View style={styles.action}>
          <Button label={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.xxl },
  center: { textAlign: 'center' },
  action: { alignSelf: 'stretch', marginTop: Spacing.sm },
});
