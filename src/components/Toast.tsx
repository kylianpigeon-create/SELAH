import { useEffect } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { DrawnCheck, SwingingBell } from '@/motion/marks';
import { Press } from '@/motion/Press';
import { Presence, Swap } from '@/motion/Swap';
import { color, radius, shadow, space, TAB_BAR_HEIGHT } from '@/theme';
import { Txt } from './ui';

type Message = { id: number; text: string; mark: 'check' | 'bell'; action?: { label: string; run: () => void } };
type Store = { current: Message | null; show: (m: Omit<Message, 'id'>) => void; hide: (id?: number) => void };

let serial = 0;
export const useToast = create<Store>((set, get) => ({
  current: null,
  show: (m) => {
    set({ current: { ...m, id: ++serial } });
    AccessibilityInfo.announceForAccessibility(m.text);
  },
  hide: (id) => {
    if (!id || get().current?.id === id) set({ current: null });
  },
}));

const DURATION = 5000;
/** Barre d'onglets, ou pied d'écran à deux boutons. */
const ABOVE = { tabs: TAB_BAR_HEIGHT + 12, footer: 128 };

export function ToastHost({ above }: { above?: 'tabs' | 'footer' }) {
  const { current, hide } = useToast();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => hide(current.id), DURATION);
    return () => clearTimeout(timer);
  }, [current, hide]);
  return (
    <View pointerEvents="box-none" style={[s.wrap, { bottom: Math.max(insets.bottom, space.lg) + (above ? ABOVE[above] : 0) }]}>
      <Presence visible={!!current} enter={{ y: 18, scale: 0.94, blur: 3 }} exit={{ y: 12, scale: 0.94, blur: 3 }} style={s.presence}>
        {current ? (
          <View style={s.toast}>
            <View key={current.id}>{current.mark === 'bell' ? <SwingingBell /> : <View style={s.check}><DrawnCheck size={12} tint={color.success} width={3} /></View>}</View>
            <Swap id={current.id} style={s.text}>
              <Txt as="label" numberOfLines={2}>{current.text}</Txt>
            </Swap>
            {current.action ? (
              <Press scaleTo={0.93} hitSlop={6} onPress={() => { current.action?.run(); hide(current.id); }} style={s.action}>
                <Txt as="detailStrong">{current.action.label}</Txt>
              </Press>
            ) : null}
          </View>
        ) : null}
      </Presence>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: space.lg, right: space.lg, alignItems: 'center' },
  presence: { width: '100%', maxWidth: 608 },
  toast: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingLeft: space.lg, paddingRight: space.sm, paddingVertical: space.sm, borderRadius: radius.full, backgroundColor: color.surface, borderWidth: 1, borderColor: color.hairline, ...shadow.elevated },
  check: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: color.success, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1 },
  action: { minHeight: 40, paddingHorizontal: space.lg, borderRadius: radius.full, backgroundColor: color.subtle, justifyContent: 'center' },
});
