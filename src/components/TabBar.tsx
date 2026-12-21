import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@/i18n';
import { Press } from '@/motion/Press';
import { animateTo } from '@/motion/presets';
import { color, radius, shadow, space, TAB_BAR_HEIGHT } from '@/theme';
import { Icon, type IconName } from './Icon';
import { Txt } from './ui';

const ICONS: Record<string, IconName> = { index: 'book', discover: 'compass', favorites: 'heart', journey: 'route' };

type Props = { index: number; routes: { key: string; name: string }[]; onSelect: (index: number) => void };

export function TabBar({ index, routes, onSelect }: Props) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const at = useSharedValue(index);
  useEffect(() => {
    at.value = animateTo(index, 'snappy', reduced);
  }, [index, at, reduced]);
  const item = (width - 4 * (routes.length - 1)) / routes.length;
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: at.value * (item + 4) }] }));
  const labels = t.tabs as Record<string, string>;
  return (
    <View style={[s.wrap, { bottom: Math.max(insets.bottom, space.lg) }]} pointerEvents="box-none">
      <View style={s.bar}>
        <View style={s.row} accessibilityRole="tablist" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          {width > 0 ? <Animated.View style={[s.pill, { width: item }, pill]} /> : null}
          {routes.map((r, i) => {
            const on = i === index;
            const tint = on ? color.text : color.secondary;
            return (
              <Press key={r.key} scaleTo={0.93} onPress={() => onSelect(i)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={labels[r.name]} style={s.item}>
                <Icon name={ICONS[r.name]} tint={tint} />
                <Txt as="micro" tint={tint} maxFontSizeMultiplier={1.2} numberOfLines={1}>{labels[r.name]}</Txt>
              </Press>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: space.lg, right: space.lg, alignItems: 'center' },
  bar: { width: '100%', maxWidth: 608, height: TAB_BAR_HEIGHT, padding: 5, backgroundColor: color.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: color.hairline, ...shadow.elevated },
  row: { flex: 1, flexDirection: 'row', gap: 4 },
  pill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: color.subtle, borderRadius: radius.md },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 },
});
