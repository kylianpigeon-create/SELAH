import { Image } from 'expo-image';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { radius } from '@/theme';

/** Bandeau tiré du visuel de marque. */
export function Banner({ height = 132, style }: { height?: number; style?: StyleProp<ViewStyle> }) {
  return <Image source={require('../../assets/brand/bandeau.jpg')} contentFit="cover" accessible={false} style={[s.image, { height }, style as object]} />;
}
const s = StyleSheet.create({ image: { width: '100%', borderRadius: radius.md } });
