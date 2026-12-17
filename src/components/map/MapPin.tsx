import { StyleSheet, View } from 'react-native';

import { Colors } from '@/constants/theme';

/** Épingle rose de la maquette : rond rose cerclé de blanc, avec sa petite pointe. */
export function MapPin({ size = 28 }: { size?: number }) {
  return (
    <View style={styles.wrap} pointerEvents="none">
      <View style={[styles.head, { width: size, height: size, borderRadius: size / 2 }]}>
        <View style={[styles.dot, { width: size / 3, height: size / 3, borderRadius: size / 6 }]} />
      </View>
      <View style={styles.tip} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  head: {
    backgroundColor: Colors.pink,
    borderWidth: 3,
    borderColor: Colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { backgroundColor: Colors.text },
  tip: {
    width: 0,
    height: 0,
    marginTop: -2,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 9,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: Colors.text,
  },
});
