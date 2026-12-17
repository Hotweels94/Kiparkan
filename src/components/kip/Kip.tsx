import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { KIP_POSES } from './poses';

/**
 * Kip, le lièvre de Kiparkan (planches K01 et K02). Style plat, sans contour.
 * `happy` : debout, sourire (K01). Les 12 moments de K02 : bienvenue (`hello`), création de RDV,
 * invitation, abonnement, heure de départ, « file ! », en route, retard, arrivée, vide,
 * position refusée, hors ligne.
 */
export type KipPose = 'happy' | keyof typeof KIP_POSES;

const fur = '#F58A3C';
const shade = '#DB6A26';
const belly = '#FFE8D2';
const ear = '#FF9DB8';
const pink = '#EE4E7A';
const ink = '#1E1416';
const cheek = '#FF6F96';

type Props = { pose?: KipPose; size?: number };

function Ear({ transform }: { transform: string }) {
  return (
    <G transform={transform}>
      <Ellipse cx="0" cy="-42" rx="17" ry="46" fill={shade} />
      <Ellipse cx="-2" cy="-44" rx="15" ry="43" fill={fur} />
      <Ellipse cx="-1" cy="-40" rx="8" ry="32" fill={ear} />
    </G>
  );
}

function Sneaker({ transform }: { transform: string }) {
  return (
    <G transform={transform}>
      <Path d="M-20 2 q-2 -20 16 -21 q12 0 18 9 q10 3 12 12 z" fill={pink} />
      <Path d="M-4 -12 l6 6 M3 -15 l6 6" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
      <Rect x="-22" y="0" width="50" height="9" rx="4.5" fill="#FFFFFF" />
    </G>
  );
}

function Eye({ cx }: { cx: number }) {
  return (
    <>
      <Ellipse cx={cx} cy="104" rx="14" ry="16.5" fill="#FFFFFF" />
      <Circle cx={cx + 2} cy="106" r="10.5" fill={ink} />
      <Circle cx={cx - 2} cy="102" r="4.2" fill="#FFFFFF" />
      <Circle cx={cx + 6} cy="111" r="2" fill="#FFFFFF" />
    </>
  );
}

export function Kip({ pose = 'happy', size = 160 }: Props) {
  if (pose !== 'happy') {
    const { Pose, label } = KIP_POSES[pose];
    return (
      <Svg
        width={size}
        height={(size * 270) / 240}
        viewBox="0 0 240 270"
        accessibilityRole="image"
        accessibilityLabel={`Kip, le lièvre de Kiparkan : ${label}`}>
        <Pose />
      </Svg>
    );
  }
  return (
    <Svg
      width={size}
      height={(size * 270) / 240}
      viewBox="0 0 240 270"
      accessibilityRole="image"
      accessibilityLabel="Kip, le lièvre de Kiparkan">
      <Ellipse cx="120" cy="252" rx="56" ry="8" fill="#000000" opacity={0.28} />
      <Ear transform="translate(101 70) rotate(-9)" />
      <Ear transform="translate(139 70) rotate(9)" />
      {/* Queue */}
      <Circle cx="166" cy="212" r="14" fill="#FFFFFF" />
      <Circle cx="170" cy="216" r="7" fill="#F1E6EA" />
      {/* Jambes et baskets */}
      <Path d="M104 214 L100 228 M136 214 L140 228" stroke={fur} strokeWidth="18" strokeLinecap="round" />
      <Sneaker transform="translate(96 234) scale(-1 1)" />
      <Sneaker transform="translate(144 234)" />
      {/* Corps */}
      <Ellipse cx="120" cy="188" rx="46" ry="44" fill={shade} />
      <Ellipse cx="116" cy="184" rx="42" ry="40" fill={fur} />
      <Ellipse cx="119" cy="196" rx="27" ry="29" fill={belly} />
      {/* Bras gauche */}
      <Path d="M86 170 Q82 188 78 206" fill="none" stroke={fur} strokeWidth="17" strokeLinecap="round" />
      <Circle cx="78" cy="206" r="10.5" fill={belly} />
      {/* Bras droit, avec la montre */}
      <>
          <Path d="M154 170 Q158 188 162 206" fill="none" stroke={fur} strokeWidth="17" strokeLinecap="round" />
          <Circle cx="159" cy="190" r="9" fill={pink} />
          <Circle cx="159" cy="190" r="5.6" fill="#FFFFFF" />
          <Path d="M159 186.8 v3.2 h2.4" stroke={ink} strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <Circle cx="162" cy="206" r="10.5" fill={belly} />
        </>
      {/* Tête */}
      <Ellipse cx="120" cy="110" rx="62" ry="52" fill={shade} />
      <Ellipse cx="116" cy="106" rx="58" ry="48" fill={fur} />
      <Ellipse cx="80" cy="128" rx="11" ry="7" fill={cheek} opacity={0.5} />
      <Ellipse cx="158" cy="128" rx="11" ry="7" fill={cheek} opacity={0.5} />
      <Ellipse cx="119" cy="128" rx="24" ry="16" fill={belly} />
      <Eye cx={96} />
      <Eye cx={142} />
      <Path d="M112 119 q7 -5 14 0 q-2 6 -7 8 q-5 -2 -7 -8 z" fill={pink} />
      <>
          <Rect x="115" y="130" width="8" height="8" rx="2" fill="#FFFFFF" />
          <Path d="M108 130 q5 6 11 0 q6 6 11 0" fill="none" stroke={ink} strokeWidth="3.5" strokeLinecap="round" />
        </>
    </Svg>
  );
}
