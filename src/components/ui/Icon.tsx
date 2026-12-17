import Svg, { Circle, Path } from 'react-native-svg';

import { Colors } from '@/constants/theme';

export type IconName = 'home' | 'history' | 'plus' | 'bell' | 'user' | 'clock' | 'pin' | 'chevron';

type Props = { name: IconName; size?: number; color?: string; strokeWidth?: number };

/** Icônes au trait de la maquette (24 × 24, bouts arrondis). */
export function Icon({ name, size = 22, color = Colors.text, strokeWidth = 2.4 }: Props) {
  const stroke = { stroke: color, strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'home' && <Path d="M4 11l8-7 8 7v9h-5v-6h-6v6H4z" {...stroke} />}
      {name === 'history' && (
        <>
          <Circle cx="12" cy="12" r="9" {...stroke} />
          <Path d="M12 7v5l3 2" {...stroke} />
        </>
      )}
      {name === 'clock' && (
        <>
          <Circle cx="12" cy="12" r="9" {...stroke} />
          <Path d="M12 7v5l3 2" {...stroke} />
        </>
      )}
      {name === 'plus' && <Path d="M12 5v14M5 12h14" {...stroke} />}
      {name === 'bell' && (
        <>
          <Path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z" {...stroke} />
          <Path d="M10 20a2 2 0 0 0 4 0" {...stroke} />
        </>
      )}
      {name === 'user' && (
        <>
          <Circle cx="12" cy="8" r="4" {...stroke} />
          <Path d="M4 21c1-4 4.5-6 8-6s7 2 8 6" {...stroke} />
        </>
      )}
      {name === 'pin' && (
        <>
          <Path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" {...stroke} />
          <Circle cx="12" cy="10" r="2.5" {...stroke} />
        </>
      )}
      {name === 'chevron' && <Path d="M9 6l6 6-6 6" {...stroke} />}
    </Svg>
  );
}
