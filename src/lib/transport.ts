import type { IconName } from '@/components/ui';
import type { Enums } from './database.types';

export type TransportMode = Enums<'transport_mode'>;

export const TRANSPORT_MODES: { mode: TransportMode; label: string; icon: IconName }[] = [
  { mode: 'transit', label: 'Transports', icon: 'transit' },
  { mode: 'bike', label: 'Vélo', icon: 'bike' },
  { mode: 'car', label: 'Voiture', icon: 'car' },
  { mode: 'walk', label: 'À pied', icon: 'walk' },
];

export function transportLabel(mode: TransportMode | null | undefined) {
  return TRANSPORT_MODES.find((t) => t.mode === mode)?.label ?? 'Transport à choisir';
}

export function transportIcon(mode: TransportMode | null | undefined): IconName {
  return TRANSPORT_MODES.find((t) => t.mode === mode)?.icon ?? 'transit';
}
