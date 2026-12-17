import { StyleSheet, View } from 'react-native';

import { Kip, type KipPose } from '@/components/kip/Kip';
import { Spacing } from '@/constants/theme';
import { Button } from './Button';
import { Text } from './Text';

type Props = {
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  /** Kip « vide » par défaut. */
  pose?: KipPose;
};

export function EmptyState({ title, message, actionLabel, onAction, secondaryLabel, onSecondary, pose = 'empty' }: Props) {
  return (
    <View style={styles.root}>
      <Kip pose={pose} size={150} />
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
      {secondaryLabel && onSecondary ? (
        <View style={styles.secondary}>
          <Button label={secondaryLabel} variant="ghost" onPress={onSecondary} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.xxl },
  center: { textAlign: 'center' },
  action: { alignSelf: 'stretch', marginTop: Spacing.sm },
  secondary: { alignSelf: 'stretch' },
});
