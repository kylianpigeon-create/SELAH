import { useEffect, useState } from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { Press } from '@/motion/Press';
import { animateTo } from '@/motion/presets';
import { color, radius, shadow, space } from '@/theme';
import { Txt } from './ui';

export type Option<T extends string> = { value: T; title: string; detail?: string; image?: ImageSourcePropType };

function Radio({ on }: { on: boolean }) {
  const reduced = useReducedMotion();
  const dot = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    dot.value = animateTo(on ? 1 : 0, 'bouncy', reduced);
  }, [on, dot, reduced]);
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, dot.value * 2), transform: [{ scale: reduced ? 1 : dot.value }] }));
  return (
    <View style={[s.radio, on && s.radioOn]}>
      <Animated.View style={[s.dot, style]} />
    </View>
  );
}

/** Une seule teinte de fond glisse d'une option à l'autre (layoutId du KP Kit). */
export function OptionGroup<T extends string>({ options, value, onChange }: { options: Option<T>[]; value: T | null; onChange: (v: T) => void }) {
  const reduced = useReducedMotion();
  const [frames, setFrames] = useState<Record<string, { y: number; h: number }>>({});
  const y = useSharedValue(0);
  const h = useSharedValue(0);
  const placed = useSharedValue(0);
  const target = value ? frames[value] : undefined;
  useEffect(() => {
    if (!target) return;
    if (!placed.value) {
      y.value = target.y;
      h.value = target.h;
      placed.value = 1;
      return;
    }
    y.value = animateTo(target.y, 'snappy', reduced);
    h.value = animateTo(target.h, 'snappy', reduced);
  }, [target, reduced, y, h, placed]);
  const tint = useAnimatedStyle(() => ({ opacity: placed.value, height: h.value, transform: [{ translateY: y.value }] }));
  return (
    <View style={s.group} accessibilityRole="radiogroup">
      <View style={s.list}>
        <Animated.View style={[s.tint, tint]} />
        {options.map((o) => {
          const on = o.value === value;
          return (
            <View
              key={o.value}
              onLayout={(e) => {
                const { y: top, height } = e.nativeEvent.layout;
                setFrames((f) => (f[o.value]?.y === top && f[o.value]?.h === height ? f : { ...f, [o.value]: { y: top, h: height } }));
              }}
            >
              <Press scaleTo={0.98} onPress={() => onChange(o.value)} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={[o.title, o.detail].filter(Boolean).join('. ')} style={[s.option, o.image ? s.withImage : null]}>
                <Radio on={on} />
                <View style={s.optionText}>
                  <Txt as="label">{o.title}</Txt>
                  {o.detail ? <Txt as="detail" tint={on ? color.text : color.secondary}>{o.detail}</Txt> : null}
                </View>
                {o.image ? <Image source={o.image} style={s.image} /> : null}
              </Press>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** Onglets segmentés : la pastille glisse avec le ressort « snappy ». */
export function Segmented<T extends string>({ options, value, onChange, bare }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; /** Sans carte, pour une ligne déjà posée dans un panneau. */ bare?: boolean }) {
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const at = useSharedValue(index);
  useEffect(() => {
    at.value = animateTo(index, 'snappy', reduced);
  }, [index, at, reduced]);
  const item = (width - 4 * (options.length - 1)) / options.length;
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: at.value * (item + 4) }] }));
  return (
    <View style={bare ? null : s.segmented} accessibilityRole="tablist">
      <View style={s.segmentedRow} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 ? <Animated.View style={[s.pill, { width: item }, pill]} /> : null}
        {options.map((o) => (
          <Press key={o.value} scaleTo={0.96} onPress={() => onChange(o.value)} accessibilityRole="tab" accessibilityState={{ selected: o.value === value }} style={s.segment}>
            <Txt as="detailStrong" tint={o.value === value ? color.text : color.secondary} style={s.center}>{o.label}</Txt>
          </Press>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  center: { textAlign: 'center' },
  group: { backgroundColor: color.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: color.hairline, padding: 10, ...shadow.card },
  list: { gap: space.xs },
  tint: { position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: color.subtle, borderRadius: radius.md },
  option: { flexDirection: 'row', gap: space.md, padding: space.md, minHeight: 52 },
  withImage: { alignItems: 'center' },
  // À 12 px du bord d'une option de rayon 10 : le rayon concentrique s'arrête à la moitié, 5.
  image: { width: 56, height: 56, borderRadius: radius.md / 2, borderWidth: 1, borderColor: color.hairline },
  optionText: { flex: 1, gap: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: color.strong, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
  radioOn: { backgroundColor: color.inverse, borderColor: color.inverse },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.onInverse },
  segmented: { backgroundColor: color.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: color.hairline, padding: 5, ...shadow.card },
  segmentedRow: { flexDirection: 'row', gap: 4 },
  pill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: color.subtle, borderRadius: radius.md },
  segment: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xs },
});
