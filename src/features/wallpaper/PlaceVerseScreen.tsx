import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Segmented } from '@/components/choices';
import { useToast } from '@/components/Toast';
import { Button, IconButton, Txt } from '@/components/ui';
import { localDate } from '@/domain/schedule';
import { useT } from '@/i18n';
import { animateTo } from '@/motion/presets';
import { Presence, Swap } from '@/motion/Swap';
import { fitVerse, readWallpaper, saveWallpaper, upcomingVerses, type Look } from '@/services/lockWallpaper';
import { color, radius, shadow, space } from '@/theme';
import { CLOCK_BOTTOM, CLOCK_TOP, LockScreen, MARGIN, SCREEN, SHORTCUTS_TOP, VerseBlock } from './LockScreen';
import { firstLook } from './look';

const PAD = { x: 16, y: 14 };
const STEP = 24;

export function PlaceVerseScreen() {
  const t = useT();
  const w = t.wallpaper;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const show = useToast((x) => x.show);
  const { photo, source } = useLocalSearchParams<{ photo?: string; source?: Look['source'] }>();
  const [start] = useState(() => {
    const status = readWallpaper();
    const entries = upcomingVerses(status?.entries);
    const { entries: _, replaced: __, ...saved } = status ?? { ...firstLook(photo ?? '', source ?? 'selah'), entries: [], replaced: false };
    return { entries, look: { ...saved, ...(photo ? { photo, source: source ?? 'photo' } : null) } as Look };
  });
  const [look, setLook] = useState(start.look);
  const [moving, setMoving] = useState(false);
  const [accepted, setAccepted] = useState(start.look.top < CLOCK_BOTTOM);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const entry = start.entries.find((e) => e.date === localDate(new Date())) ?? start.entries[0];
  const fit = fitVerse(look, entry.text);
  const lowest = SCREEN.height - insets.bottom - space.lg - fit.height;
  const highest = insets.top + PAD.y;
  const top = useSharedValue(fit.top);
  const from = useSharedValue(0);
  useEffect(() => {
    top.value = animateTo(fit.top, 'snappy', reduced);
  }, [fit.top, top, reduced]);

  // Sous les raccourcis, la limite basse suit le choix de la personne. Ailleurs, un verset plus long s'arrête au-dessus.
  const settle = (y: number) => {
    const next = Math.max(highest, Math.min(lowest, y));
    setLook((l) => ({ ...l, top: next, bottom: Math.max(SHORTCUTS_TOP - 16, next + fit.height) }));
    setAccepted(false);
    setMoving(false);
  };
  const drag = Gesture.Pan()
    .onStart(() => {
      from.value = top.value;
      scheduleOnRN(setMoving, true);
    })
    .onUpdate((e) => {
      top.value = Math.max(highest, Math.min(lowest, from.value + e.translationY));
    })
    .onFinalize((_, done) => {
      if (done) scheduleOnRN(settle, top.value);
      else scheduleOnRN(setMoving, false);
    });
  const placed = useAnimatedStyle(() => ({ transform: [{ translateY: top.value - PAD.y }] }));

  const close = !moving && !accepted && fit.top < CLOCK_BOTTOM;
  const change = (patch: Partial<Look>) => setLook((l) => ({ ...l, ...patch }));
  const save = async () => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      await saveWallpaper(look, start.entries);
      show({ text: w.done, mark: 'check' });
      router.back();
    } catch (e) {
      console.warn(e);
      setFailed(true);
    }
    setBusy(false);
  };
  const zones = moving || close;
  const zoneInk = look.tone === 'light' ? color.onInverse : color.text;
  const zone = (label: string, y: number, height: number) => (
    <View style={[s.zone, { top: y, height, borderColor: zoneInk }]}>
      <View style={[s.zoneFill, { backgroundColor: zoneInk }]} />
      <Txt as="micro" tint={zoneInk} style={s.zoneLabel}>{label}</Txt>
    </View>
  );

  return (
    <GestureHandlerRootView style={s.root}>
      <StatusBar style={look.tone === 'light' ? 'light' : 'dark'} />
      <LockScreen look={look} fit={fit} dim>
        <Presence visible={zones} enter={{}} exit={{}} style={s.layer}>
          <View style={s.zones} pointerEvents="none">
            {zone(w.clockZone, CLOCK_TOP, CLOCK_BOTTOM - CLOCK_TOP)}
            {moving ? zone(w.shortcutZone, SHORTCUTS_TOP, SCREEN.height - SHORTCUTS_TOP - space.xl) : null}
          </View>
        </Presence>
        <GestureDetector gesture={drag}>
          <Animated.View
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={`${entry.text} ${entry.reference}`}
            accessibilityHint={w.hint}
            accessibilityActions={[{ name: 'increment', label: w.up }, { name: 'decrement', label: w.down }]}
            onAccessibilityAction={(e) => settle(look.top + (e.nativeEvent.actionName === 'increment' ? -STEP : STEP))}
            style={[s.verse, { borderColor: close ? WARNING : zoneInk, borderWidth: close ? 2 : 1.5 }, placed]}
          >
            <View style={{ margin: close ? -2 : -1.5 }}>
              <VerseBlock look={look} fit={fit} entry={entry} />
            </View>
          </Animated.View>
        </GestureDetector>
      </LockScreen>
      <Presence visible={!moving} enter={{ y: 24 }} exit={{ y: 24 }} style={[s.bottom, { bottom: Math.max(insets.bottom, space.lg) }]}>
        <View style={s.panel}>
          <Swap id={close ? 'close' : 'look'} layerStyle={s.rows}>
            {close ? (
              <>
                <View style={s.message}>
                  <Txt as="card" accessibilityRole="alert">{w.closeTitle}</Txt>
                  <Txt as="detail" tint={color.secondary}>{w.closeText}</Txt>
                </View>
                <Button label={w.lower} onPress={() => settle(CLOCK_BOTTOM + PAD.y + space.sm)} />
                <Button kind="ghost" label={w.leave} onPress={() => setAccepted(true)} />
              </>
            ) : (
              <>
                <Txt as="detail" tint={color.secondary} style={s.hint}>{w.hint}</Txt>
                <Line label={w.size}><Segmented bare value={look.size} onChange={(size) => change({ size })} options={(['small', 'medium', 'large'] as const).map((x) => ({ value: x, label: w.sizes[x] }))} /></Line>
                <Line label={w.align}><Segmented bare value={look.align} onChange={(align) => change({ align })} options={(['left', 'center', 'right'] as const).map((x) => ({ value: x, label: w.aligns[x] }))} /></Line>
                <Line label={w.tone}><Segmented bare value={look.tone} onChange={(tone) => change({ tone })} options={(['light', 'dark'] as const).map((x) => ({ value: x, label: w.tones[x] }))} /></Line>
                {failed ? <Txt as="detail" accessibilityRole="alert" style={s.hint}>{w.error}</Txt> : null}
                <Button label={w.use} onPress={save} style={s.use} />
              </>
            )}
          </Swap>
        </View>
      </Presence>
      {!moving ? <View style={[s.back, { top: insets.top + space.sm }]}><IconButton icon="back" label={t.common.back} onPress={() => router.back()} /></View> : null}
    </GestureHandlerRootView>
  );
}

function Line({ label, children }: { label: string; children: React.ReactNode }) {
  // En grand texte, le libellé passe au-dessus : à côté, les mots se couperaient.
  const stacked = useWindowDimensions().fontScale > 1.15;
  return (
    <View style={stacked ? null : s.line}>
      <Txt as="detail" tint={color.secondary} style={stacked ? s.above : s.label}>{label}</Txt>
      <View style={stacked ? null : s.choices} accessibilityLabel={label}>{children}</View>
    </View>
  );
}

/** amber/400 du KP KIT. */
const WARNING = '#FBBF24';

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.inverse },
  layer: { position: 'absolute', top: 0, left: 0, width: SCREEN.width, height: SCREEN.height },
  zones: { width: SCREEN.width, height: SCREEN.height },
  zone: { position: 'absolute', left: space.lg, right: space.lg, borderWidth: 1, borderRadius: radius.xl, paddingHorizontal: 14, paddingVertical: 10, overflow: 'hidden' },
  zoneFill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.12 },
  // À droite : le bouton retour occupe le coin gauche.
  zoneLabel: { textAlign: 'right' },
  verse: { position: 'absolute', top: 0, left: MARGIN - PAD.x, right: MARGIN - PAD.x, paddingHorizontal: PAD.x, paddingVertical: PAD.y, borderRadius: radius.lg, borderStyle: 'dashed' },
  bottom: { position: 'absolute', left: space.lg, right: space.lg },
  panel: { backgroundColor: color.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: color.hairline, padding: 10, ...shadow.elevated },
  rows: { gap: space.xs },
  message: { padding: space.sm, gap: space.xs },
  hint: { textAlign: 'center', paddingVertical: space.xs },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  label: { width: 72, paddingLeft: space.xs },
  above: { paddingLeft: space.xs },
  choices: { flex: 1 },
  use: { marginTop: space.sm },
  back: { position: 'absolute', left: space.lg },
});
