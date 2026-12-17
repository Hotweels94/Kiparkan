/**
 * Jetons de design de Kiparkan : maquette 2 « sombre dégradé ».
 * Source : planche « Maquette retenue : sombre dégradé » (V2-E01 à V2-E31).
 */

export const Colors = {
  background: '#141113',
  backgroundGlow: '#6B2A33',
  backgroundGlowMid: '#2A1A1D',
  card: '#242022',
  cardBorder: 'rgba(255,255,255,0.09)',
  tabBar: '#0B090A',
  text: '#FFFFFF',
  textSecondary: '#B7ACAF',
  pink: '#EE4E7A',
  orange: '#F58A3C',
  blue: '#3F5BF2',
  gradientStart: '#D8336A',
  gradientEnd: '#E8602D',
  chip: 'rgba(255,255,255,0.10)',
  danger: '#FF5A5F',
  success: '#3BD188',
} as const;

/** Dégradé principal (100°), pour expo-linear-gradient. */
export const Gradient = {
  colors: [Colors.gradientStart, Colors.gradientEnd] as const,
  start: { x: 0, y: 0.4 },
  end: { x: 1, y: 0.6 },
};

export const Fonts = {
  regular: 'Outfit_400Regular',
  medium: 'Outfit_500Medium',
  semibold: 'Outfit_600SemiBold',
  bold: 'Outfit_700Bold',
  extrabold: 'Outfit_800ExtraBold',
  black: 'Outfit_900Black',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radius = {
  sm: 12,
  md: 16,
  card: 22,
  pill: 999,
} as const;

/** Hauteur réservée en bas des écrans pour la barre flottante. */
export const TabBarSpace = 110;
