import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';

import { Colors, Radius } from '@/constants/theme';

import { darkMapStyle } from './map-style';
import { MapPin } from './MapPin';

type Props = {
  latitude: number;
  longitude: number;
  height?: number;
  style?: StyleProp<ViewStyle>;
};

/** Aperçu du lieu du rendez-vous : petite carte fixe avec l'épingle rose. */
export function PlaceMap({ latitude, longitude, height = 150, style }: Props) {
  const region = { latitude, longitude, latitudeDelta: 0.008, longitudeDelta: 0.008 };
  return (
    <View style={[styles.frame, { height }, style]}>
      <MapView
        // La clé change avec le lieu pour recentrer la carte sans la rendre interactive.
        key={`${latitude},${longitude}`}
        style={StyleSheet.absoluteFill}
        provider={PROVIDER_DEFAULT}
        initialRegion={region}
        customMapStyle={darkMapStyle}
        userInterfaceStyle="dark"
        liteMode={Platform.OS === 'android'}
        scrollEnabled={false}
        zoomEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
        showsPointsOfInterests={false}
        accessibilityLabel="Carte du lieu du rendez-vous">
        <Marker coordinate={{ latitude, longitude }} anchor={{ x: 0.5, y: 1 }} tracksViewChanges={false}>
          <MapPin />
        </Marker>
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: Radius.md,
    overflow: 'hidden',
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
});
