import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';

import { Kip } from '@/components/kip/Kip';
import { Button, Card, Chip, Icon, OptionCard, Text } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { reverseGeocode, type AddressResult } from '@/lib/geocoding';
import type { Departure } from '@/lib/meetups';
import { fetchMyPlaces, saveMyPlace, type SavedPlace } from '@/lib/places';
import { TRANSPORT_MODES, type TransportMode } from '@/lib/transport';
import { AddressSearchModal } from './AddressSearchModal';

type Props = {
  departure: Departure | null;
  onDepartureChange: (departure: Departure) => void;
  transport: TransportMode;
  onTransportChange: (mode: TransportMode) => void;
  /** Pour favoriser les adresses proches dans la recherche. */
  near?: { latitude: number; longitude: number } | null;
  /** `chips` : bloc compact (page « Mon départ »). `cards` : grandes lignes des étapes de création. */
  layout?: 'chips' | 'cards';
  /** Partie à afficher : tout, seulement d'où je pars, ou seulement le transport. */
  part?: 'all' | 'origin' | 'transport';
};

type SearchTarget = 'home' | 'work' | 'address';

const SEARCH_TITLES: Record<SearchTarget, string> = {
  home: 'Ton adresse Maison',
  work: 'Ton adresse Travail',
  address: "D'où tu pars ?",
};

const PLACE_LABEL = { home: 'Maison', work: 'Travail' } as const;

/** Retrouve « Maison » ou « Travail » à partir du libellé enregistré sur le rendez-vous. */
export function departureKindFromLabel(label: string): Departure['kind'] {
  if (label === PLACE_LABEL.home) return 'home';
  if (label === PLACE_LABEL.work) return 'work';
  return 'address';
}

/** Bloc « Mon départ » : d'où je pars (Maison, Travail, position, adresse) et comment. */
export function DepartureEditor({
  departure,
  onDepartureChange,
  transport,
  onTransportChange,
  near,
  layout = 'chips',
  part = 'all',
}: Props) {
  const [places, setPlaces] = useState<SavedPlace[]>([]);
  const [searchFor, setSearchFor] = useState<SearchTarget | null>(null);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [positionDenied, setPositionDenied] = useState(false);

  useEffect(() => {
    fetchMyPlaces()
      .then(setPlaces)
      .catch((e) => console.warn(e));
  }, []);

  const placeOf = (kind: 'home' | 'work') => places.find((p) => p.kind === kind);

  const pickPlace = (kind: 'home' | 'work') => {
    setError(null);
    const place = placeOf(kind);
    if (!place) {
      setSearchFor(kind);
      return;
    }
    onDepartureChange({ kind, label: PLACE_LABEL[kind], latitude: place.latitude, longitude: place.longitude });
  };

  const pickPosition = async () => {
    setError(null);
    setPositionDenied(false);
    setLocating(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        // Position refusée (V2-E30) : on explique et on propose l'adresse ou les réglages.
        setPositionDenied(true);
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude, longitude } = position.coords;
      const address = await reverseGeocode(latitude, longitude).catch(() => null);
      onDepartureChange({ kind: 'position', label: address?.label ?? 'Ma position', latitude, longitude });
    } catch (e) {
      console.warn(e);
      setError("Impossible de trouver ta position. Réessaie dehors ou choisis une adresse.");
    } finally {
      setLocating(false);
    }
  };

  const typeAddress = () => {
    setPositionDenied(false);
    setSearchFor('address');
  };

  const onAddressPicked = async (address: AddressResult) => {
    setPositionDenied(false);
    const target = searchFor;
    if (target === 'home' || target === 'work') {
      try {
        await saveMyPlace(target, address, placeOf(target)?.id);
        setPlaces(await fetchMyPlaces());
      } catch (e) {
        console.warn(e);
        setError("L'adresse n'a pas pu être enregistrée dans ton profil, mais elle est bien utilisée pour ce rendez-vous.");
      }
      onDepartureChange({ kind: target, label: PLACE_LABEL[target], latitude: address.latitude, longitude: address.longitude });
      return;
    }
    onDepartureChange({ kind: 'address', label: address.label, latitude: address.latitude, longitude: address.longitude });
  };

  const selectedKind = departure?.kind ?? null;
  const savedPlace = selectedKind === 'home' || selectedKind === 'work' ? placeOf(selectedKind) : undefined;
  const summary = savedPlace ? savedPlace.address : departure?.kind !== 'home' && departure?.kind !== 'work' ? departure?.label : null;
  const showOrigin = part !== 'transport';
  const showTransport = part !== 'origin';

  const deniedCard = positionDenied ? (
    <Card>
      <View style={styles.denied}>
        <Kip pose="lost" size={84} />
        <View style={styles.deniedTexts}>
          <Text variant="bodyStrong">Sans ta position, pas de calcul auto.</Text>
          <Text variant="caption" secondary>
            Pas de souci. Tu peux l&apos;autoriser dans les réglages, ou simplement taper ton adresse de départ. Kiparkan ne
            suit jamais ta position en dehors du trajet.
          </Text>
        </View>
      </View>
      <Button label="Taper mon adresse" onPress={typeAddress} />
      <Button label="Ouvrir les réglages" variant="ghost" onPress={() => Linking.openSettings()} />
    </Card>
  ) : null;

  const errorText = error ? (
    <Text variant="caption" color={Colors.danger}>
      {error}
    </Text>
  ) : null;

  const searchModal = (
    <AddressSearchModal
      visible={searchFor !== null}
      title={searchFor ? SEARCH_TITLES[searchFor] : ''}
      near={near}
      onClose={() => setSearchFor(null)}
      onSelect={onAddressPicked}
    />
  );

  if (layout === 'cards') {
    const placeSubtitle = (kind: 'home' | 'work') => placeOf(kind)?.address ?? 'Ajouter mon adresse';
    const editPlace = (kind: 'home' | 'work') =>
      placeOf(kind) ? (
        <Pressable onPress={() => setSearchFor(kind)} accessibilityRole="button" hitSlop={8}>
          <Text variant="caption" color={Colors.pink}>
            Modifier
          </Text>
        </Pressable>
      ) : undefined;
    return (
      <View style={styles.root}>
        {showOrigin ? (
          <>
            <OptionCard
              title="Ma position actuelle"
              subtitle={selectedKind === 'position' ? departure?.label : 'Le plus simple'}
              icon={locating ? <ActivityIndicator color={Colors.text} /> : <Icon name="locate" />}
              selected={selectedKind === 'position'}
              onPress={pickPosition}
            />
            {deniedCard}
            <OptionCard
              title="Maison"
              subtitle={placeSubtitle('home')}
              icon={<Icon name="home" />}
              selected={selectedKind === 'home'}
              onPress={() => pickPlace('home')}
              trailing={selectedKind === 'home' ? editPlace('home') : undefined}
            />
            <OptionCard
              title="Travail"
              subtitle={placeSubtitle('work')}
              icon={<Icon name="work" />}
              selected={selectedKind === 'work'}
              onPress={() => pickPlace('work')}
              trailing={selectedKind === 'work' ? editPlace('work') : undefined}
            />
            <OptionCard
              title="Une autre adresse"
              subtitle={selectedKind === 'address' ? departure?.label : 'Je la tape moi-même'}
              icon={<Icon name="search" />}
              selected={selectedKind === 'address'}
              onPress={() => setSearchFor('address')}
            />
            {errorText}
          </>
        ) : null}
        {showTransport
          ? TRANSPORT_MODES.map((t) => (
              <OptionCard
                key={t.mode}
                title={t.label}
                subtitle={t.hint}
                icon={<Icon name={t.icon} />}
                selected={transport === t.mode}
                onPress={() => onTransportChange(t.mode)}
              />
            ))
          : null}
        {searchModal}
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {showOrigin ? (
        <>
          <View style={styles.chips}>
            <Chip
              label="Maison"
              selected={selectedKind === 'home'}
              onPress={() => pickPlace('home')}
              icon={<Icon name="home" size={16} />}
            />
            <Chip
              label="Travail"
              selected={selectedKind === 'work'}
              onPress={() => pickPlace('work')}
              icon={<Icon name="work" size={16} />}
            />
            <Chip
              label="Ma position"
              selected={selectedKind === 'position'}
              onPress={pickPosition}
              icon={locating ? <ActivityIndicator size="small" color={Colors.text} /> : <Icon name="locate" size={16} />}
            />
            <Chip
              label="Autre adresse"
              selected={selectedKind === 'address'}
              onPress={() => setSearchFor('address')}
              icon={<Icon name="search" size={16} />}
            />
          </View>

          {departure ? (
            <View style={styles.summary}>
              <Icon name="pin" size={18} color={Colors.orange} />
              <Text variant="caption" style={styles.summaryText} numberOfLines={2}>
                {summary ?? departure.label}
              </Text>
              {savedPlace ? (
                <Pressable
                  onPress={() => setSearchFor(savedPlace.kind as 'home' | 'work')}
                  accessibilityRole="button"
                  hitSlop={8}>
                  <Text variant="caption" color={Colors.pink}>
                    Modifier
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : (
            <Text variant="caption" secondary>
              Choisis d&apos;où tu pars : Kip s&apos;en sert pour calculer ton heure de départ.
            </Text>
          )}
          {deniedCard}
          {errorText}
        </>
      ) : null}

      {showTransport ? (
        <>
          <Text variant="caption" secondary>
            Comment tu y vas ?
          </Text>
          <View style={styles.chips}>
            {TRANSPORT_MODES.map((t) => (
              <Chip
                key={t.mode}
                label={t.label}
                selected={transport === t.mode}
                onPress={() => onTransportChange(t.mode)}
                icon={<Icon name={t.icon} size={16} />}
              />
            ))}
          </View>
        </>
      ) : null}

      {searchModal}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: Spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: Colors.chip,
  },
  summaryText: { flex: 1 },
  denied: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  deniedTexts: { flex: 1, gap: 4 },
});
