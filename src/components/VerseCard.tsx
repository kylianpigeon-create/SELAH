import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { CARD, CARD_LINE_HEIGHT, CARD_PADDING_X, CARD_WIDTH, CREDIT_LINE, verseSize, type CardFormat } from '@/domain/verseCard';
import { color, type } from '@/theme';
import { Logo } from './Logo';

export type CardBackground = 'color' | 'white';
type Props = { text: string; reference: string; translation: string; format: CardFormat; background: CardBackground; width: number; style?: StyleProp<ViewStyle>; onReady?: () => void };

const LOGO_WIDTH = 90;

/**
 * Carte de verset (Figma, page DESIGN SYSTEM). Toutes les mesures suivent `width` : l'aperçu et l'image partagée sont le même dessin.
 * Image de React Native et non expo-image : la capture dessine sans accélération matérielle.
 */
export function VerseCard({ text, reference, translation, format, background, width, style, onReady }: Props) {
  const k = width / CARD_WIDTH;
  const onImage = background === 'color';
  const ink = onImage ? color.onInverse : color.text;
  const size = verseSize(text, format, translation.split('\n').length) * k;
  const { height, paddingY } = CARD[format];
  return (
    <View style={[s.card, { width, height: height * k, paddingHorizontal: CARD_PADDING_X * k, paddingVertical: paddingY * k }, style]}>
      {onImage ? (
        <>
          <Image source={require('../../assets/brand/visuel.jpg')} resizeMode="cover" fadeDuration={0} onLoad={onReady} style={s.cover} />
          <View style={[s.cover, s.veil]} />
        </>
      ) : null}
      <Text allowFontScaling={false} style={[type.verse, { color: ink, fontSize: size, lineHeight: size * CARD_LINE_HEIGHT }]}>{text}</Text>
      <View style={[s.foot, { gap: 16 * k }]}>
        <View style={[s.source, { gap: 2 * k }]}>
          <Text allowFontScaling={false} style={[type.detailStrong, { color: ink, fontSize: 14 * k, lineHeight: 20 * k }]}>{reference}</Text>
          <Text allowFontScaling={false} style={[type.micro, { color: onImage ? ink : color.secondary, fontSize: 12 * k, lineHeight: CREDIT_LINE * k }]}>{translation}</Text>
        </View>
        {onImage ? (
          <Logo width={LOGO_WIDTH * k} />
        ) : (
          <Image source={require('../../assets/brand/logo-couleur.png')} resizeMode="contain" fadeDuration={0} onLoad={onReady} style={{ width: LOGO_WIDTH * k, height: (LOGO_WIDTH * k * 156) / 638 }} />
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: color.surface, overflow: 'hidden', justifyContent: 'space-between' },
  cover: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: undefined, height: undefined },
  // 0,4 : le blanc garde au moins 4,9 de contraste sur le bleu le plus clair du visuel.
  veil: { backgroundColor: color.inverse, opacity: 0.4 },
  foot: { flexDirection: 'row', alignItems: 'flex-end' },
  source: { flex: 1 },
});
