import * as Location from 'expo-location';
import { useRef, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import MapView, { PROVIDER_DEFAULT, type Region } from 'react-native-maps';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { Button, IconButton, Text } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { reverseGeocode, type AddressResult } from '@/lib/geocoding';

import { darkMapStyle } from './map-style';
import { MapPin } from './MapPin';

type Props = {
  visible: boolean;
  onClose: () => void;
  onSelect: (address: AddressResult) => void;
  /** Point de départ de la carte (sinon : position connue, sinon Paris). */
  near?: { latitude: number; longitude: number } | null;
};

const PARIS = { latitude: 48.8566, longitude: 2.3522 };

/** « Tu ne trouves pas ? » : on déplace la carte sous l'épingle fixe, puis on valide. */
export function PinPickerModal({ visible, onClose, onSelect, near }: Props) {
  const map = useRef<MapView>(null);
  const [center, setCenter] = useState(near ?? PARIS);
  const [saving, setSaving] = useState(false);

  const onShow = async () => {
    if (near) return;
    // Sans redemander l'autorisation : seulement si l'utilisateur l'a déjà donnée.
    const { granted } = await Location.getForegroundPermissionsAsync().catch(() => ({ granted: false }));
    if (!granted) return;
    const last = await Location.getLastKnownPositionAsync().catch(() => null);
    if (!last) return;
    const point = { latitude: last.coords.latitude, longitude: last.coords.longitude };
    setCenter(point);
    map.current?.animateToRegion({ ...point, latitudeDelta: 0.01, longitudeDelta: 0.01 }, 300);
  };

  const confirm = async () => {
    setSaving(true);
    const { latitude, longitude } = center;
    const address = await reverseGeocode(latitude, longitude).catch(() => null);
    setSaving(false);
    onSelect({
      id: `pin:${latitude.toFixed(6)},${longitude.toFixed(6)}`,
      label: address?.label ?? 'Point sur la carte',
      name: address?.name ?? 'Point sur la carte',
      city: address?.city ?? '',
      latitude,
      longitude,
    });
    onClose();
  };

  const initialRegion: Region = { ...(near ?? PARIS), latitudeDelta: 0.01, longitudeDelta: 0.01 };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose} onShow={onShow}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
          <View style={styles.header}>
            <View style={styles.headerTexts}>
              <Text variant="heading">Pose l&apos;épingle</Text>
              <Text variant="caption" secondary>
                Déplace la carte pour mettre l&apos;épingle sur le lieu exact.
              </Text>
            </View>
            <IconButton icon="close" onPress={onClose} accessibilityLabel="Fermer" />
          </View>
          <View style={styles.mapFrame}>
            <MapView
              ref={map}
              style={StyleSheet.absoluteFill}
              provider={PROVIDER_DEFAULT}
              initialRegion={initialRegion}
              customMapStyle={darkMapStyle}
              userInterfaceStyle="dark"
              showsUserLocation
              toolbarEnabled={false}
              onRegionChangeComplete={(region) => setCenter({ latitude: region.latitude, longitude: region.longitude })}
            />
            <View style={styles.pinOverlay} pointerEvents="none">
              <MapPin size={34} />
            </View>
          </View>
          <Button label="Choisir ce point" onPress={confirm} loading={saving} />
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background, paddingHorizontal: Spacing.xl, gap: Spacing.lg },
  header: { flexDirection: 'row', alignItems: 'flex-start', paddingTop: Spacing.lg, gap: Spacing.md },
  headerTexts: { flex: 1, gap: 4 },
  mapFrame: {
    flex: 1,
    borderRadius: Radius.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    marginBottom: Spacing.sm,
  },
  // L'épingle pointe sur le centre exact de la carte : on la remonte de sa hauteur.
  pinOverlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', paddingBottom: 44 },
});
