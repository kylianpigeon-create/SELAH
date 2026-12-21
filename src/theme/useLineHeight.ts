import { StyleSheet, useWindowDimensions, type StyleProp, type TextStyle } from 'react-native';

/** En dessous, l'interligne n'a pas de marge pour l'agrandissement du texte. */
const TIGHT = 1.45;

/**
 * Depuis Android 14, les grandes tailles grossissent moins que les petites : l'interligne (30) grandit moins que le texte (24),
 * et le bas des lettres est coupé. Dès que le texte est agrandi, les styles serrés prennent donc l'interligne naturel de la police.
 */
export function useLineHeight(style: StyleProp<TextStyle>): TextStyle | null {
  const { fontScale } = useWindowDimensions();
  const { fontSize, lineHeight } = StyleSheet.flatten(style) ?? {};
  return fontScale > 1 && fontSize && lineHeight && lineHeight / fontSize < TIGHT ? { lineHeight: undefined } : null;
}
