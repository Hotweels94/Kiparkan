import type { AddressResult } from '@/lib/geocoding';

type Props = {
  visible: boolean;
  onClose: () => void;
  onSelect: (address: AddressResult) => void;
  near?: { latitude: number; longitude: number } | null;
};

/** Pas de carte sur le web. */
export function PinPickerModal(_props: Props) {
  return null;
}
