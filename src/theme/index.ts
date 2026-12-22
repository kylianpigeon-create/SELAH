import { Platform, type TextStyle, type ViewStyle } from 'react-native';

/** Jetons de KP KIT (Figma SELAH, page DESIGN SYSTEM). */
export const color = {
  canvas: '#F7F7F9',
  surface: '#FFFFFF',
  subtle: '#F3F4F6',
  tile: '#ECEDF1',
  inverse: '#111827',
  text: '#111827',
  secondary: '#6B7280',
  onInverse: '#FFFFFF',
  hairline: '#E5E7EB',
  strong: '#D1D5DB',
  success: '#16A34A',
  successBg: '#DCFCE7',
  danger: '#EF4444',
} as const;

/** Familles du tableau des livres : teintes pâles tirées du paysage SELAH (nuit, sable, braise). Le texte reste en `color.text`. */
export const family = {
  law: '#F4E4CD',
  history: '#D5E5EA',
  poetry: '#F7DCD0',
  major: '#DFD5E3',
  minor: '#ECE5EF',
  gospels: '#F3C9B1',
  letters: '#D9E1F1',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/** Rayons concentriques : carte 20 (filet 1 + marge 10) → 10 ; barre 16 (filet 1 + marge 5) → 10. */
export const radius = { md: 10, lg: 16, xl: 20, full: 9999 } as const;

/** Android désigne une police par le nom de son fichier, iOS par son nom interne (PostScript). */
export const font =
  Platform.OS === 'ios'
    ? { regular: 'Inter-Regular', medium: 'Inter-Medium', semibold: 'Inter-SemiBold', verse: 'Lora-Regular' }
    : { regular: 'Inter_400Regular', medium: 'Inter_500Medium', semibold: 'Inter_600SemiBold', verse: 'Lora_400Regular' };

const base: TextStyle = { color: color.text, ...(Platform.OS === 'android' ? { includeFontPadding: false } : null) };
const style = (fontFamily: string, fontSize: number, lineHeight: number, tracking = 0): TextStyle => ({
  ...base,
  fontFamily,
  fontSize,
  lineHeight,
  letterSpacing: fontSize * tracking,
});

export const type = {
  display: style(font.semibold, 28, 34, -0.02),
  page: style(font.semibold, 24, 30, -0.02),
  card: style(font.semibold, 17, 22, -0.01),
  label: style(font.medium, 16, 22, -0.005),
  body: style(font.regular, 16, 24),
  detail: style(font.regular, 14, 20),
  detailStrong: style(font.medium, 14, 20),
  micro: style(font.medium, 12, 16),
  verse: style(font.verse, 19, 32),
  excerpt: style(font.verse, 17, 28),
} as const;

export type TypeName = keyof typeof type;

export const shadow = {
  pill: { boxShadow: '0 1px 2px rgba(15,23,42,0.05), 0 2px 8px rgba(15,23,42,0.04)' },
  card: { boxShadow: '0 1px 2px rgba(15,23,42,0.04), 0 4px 12px rgba(15,23,42,0.035)' },
  elevated: { boxShadow: '0 2px 6px rgba(15,23,42,0.05), 0 12px 32px rgba(15,23,42,0.08)' },
} satisfies Record<string, ViewStyle>;

export const TAB_BAR_HEIGHT = 64;
