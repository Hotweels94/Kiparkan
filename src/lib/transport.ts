import type { IconName } from '@/components/ui';
import type { Enums } from './database.types';

export type TransportMode = Enums<'transport_mode'>;

export const TRANSPORT_MODES: { mode: TransportMode; label: string; icon: IconName; hint: string }[] = [
  { mode: 'transit', label: 'Transports', icon: 'transit', hint: 'Métro, bus, RER, tram' },
  { mode: 'bike', label: 'Vélo', icon: 'bike', hint: 'Perso ou en libre-service' },
  { mode: 'car', label: 'Voiture', icon: 'car', hint: 'Trajet par la route, sans le trafic' },
  { mode: 'walk', label: 'À pied', icon: 'walk', hint: 'Tranquille' },
];

export function transportLabel(mode: TransportMode | null | undefined) {
  return TRANSPORT_MODES.find((t) => t.mode === mode)?.label ?? 'Transport à choisir';
}

export function transportIcon(mode: TransportMode | null | undefined): IconName {
  return TRANSPORT_MODES.find((t) => t.mode === mode)?.icon ?? 'transit';
}
