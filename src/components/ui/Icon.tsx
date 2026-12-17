import Svg, { Circle, Path } from 'react-native-svg';

import { Colors } from '@/constants/theme';

export type IconName =
  | 'home'
  | 'history'
  | 'plus'
  | 'bell'
  | 'user'
  | 'clock'
  | 'pin'
  | 'chevron'
  | 'back'
  | 'close'
  | 'search'
  | 'work'
  | 'locate'
  | 'share'
  | 'copy'
  | 'check'
  | 'calendar'
  | 'walk'
  | 'bike'
  | 'car'
  | 'transit'
  | 'lock'
  | 'chat'
  | 'vote'
  | 'offline'
  | 'camera';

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
      {name === 'back' && <Path d="M15 6l-6 6 6 6" {...stroke} />}
      {name === 'close' && <Path d="M6 6l12 12M18 6L6 18" {...stroke} />}
      {name === 'search' && (
        <>
          <Circle cx="11" cy="11" r="7" {...stroke} />
          <Path d="M20 20l-4-4" {...stroke} />
        </>
      )}
      {name === 'work' && (
        <>
          <Path d="M4 8h16v11H4z" {...stroke} />
          <Path d="M9 8V5h6v3M4 13h16" {...stroke} />
        </>
      )}
      {name === 'locate' && <Path d="M3 11l18-8-8 18-2-8z" {...stroke} />}
      {name === 'share' && (
        <>
          <Path d="M12 3v12M7 8l5-5 5 5" {...stroke} />
          <Path d="M5 13v7h14v-7" {...stroke} />
        </>
      )}
      {name === 'copy' && (
        <>
          <Path d="M9 9h11v11H9z" {...stroke} />
          <Path d="M5 15H4V4h11v1" {...stroke} />
        </>
      )}
      {name === 'check' && <Path d="M5 12l5 5 9-10" {...stroke} />}
      {name === 'calendar' && (
        <>
          <Path d="M4 6h16v14H4z" {...stroke} />
          <Path d="M4 10h16M8 3v4M16 3v4" {...stroke} />
        </>
      )}
      {name === 'walk' && (
        <>
          <Circle cx="13" cy="4.5" r="1.8" {...stroke} />
          <Path d="M10 21l2.5-6.5L15 17v4M8 12l3-4.5h3l2 4 2.5 1M12.5 14.5L11 7.5" {...stroke} />
        </>
      )}
      {name === 'bike' && (
        <>
          <Circle cx="6" cy="16" r="3.5" {...stroke} />
          <Circle cx="18" cy="16" r="3.5" {...stroke} />
          <Path d="M6 16l4-8h5l3 8M10 8l3 8h-1M14 5h2" {...stroke} />
        </>
      )}
      {name === 'car' && (
        <>
          <Path d="M4 16v-4l2-5h12l2 5v4z" {...stroke} />
          <Path d="M4 12h16M7 16v3M17 16v3" {...stroke} />
        </>
      )}
      {name === 'transit' && (
        <>
          <Path d="M6 4h12v12H6z" {...stroke} />
          <Path d="M6 11h12M9 20l-1.5 1M15 20l1.5 1M9 16l-1 4M15 16l1 4" {...stroke} />
        </>
      )}
      {name === 'lock' && (
        <>
          <Path d="M6 11h12v9H6z" {...stroke} />
          <Path d="M8.5 11V8a3.5 3.5 0 017 0v3" {...stroke} />
        </>
      )}
      {name === 'chat' && <Path d="M5 5h14v10h-8l-4 4v-4H5z" {...stroke} />}
      {name === 'vote' && (
        <>
          <Path d="M5 12l4 4 10-10" {...stroke} />
          <Path d="M5 20h14" {...stroke} />
        </>
      )}
      {name === 'offline' && (
        <>
          <Path d="M3 9a14 14 0 0118 0M6 12.5a9 9 0 0112 0M9 16a4 4 0 016 0" {...stroke} />
          <Path d="M4 4l16 16" {...stroke} />
        </>
      )}
      {name === 'camera' && (
        <>
          <Path d="M4 8h3l2-3h6l2 3h3v11H4z" {...stroke} />
          <Circle cx="12" cy="13" r="3.5" {...stroke} />
        </>
      )}
    </Svg>
  );
}
