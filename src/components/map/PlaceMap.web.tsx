import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, Text } from '@/components/ui';
import { Colors, Radius } from '@/constants/theme';

type Props = {
  latitude: number;
  longitude: number;
  height?: number;
  style?: StyleProp<ViewStyle>;
};

/** Pas de carte sur le web : un simple encart. */
export function PlaceMap({ height = 150, style }: Props) {
  return (
    <View style={[styles.frame, { height }, style]}>
      <Icon name="pin" size={24} color={Colors.pink} />
      <Text variant="caption" secondary>
        Carte disponible dans l&apos;app
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: Radius.md,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
