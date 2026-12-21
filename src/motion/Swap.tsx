import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { scheduleOnRN } from 'react-native-worklets';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { animateTo, type MotionName } from './presets';

export type Offset = { x?: number; y?: number; scale?: number; blur?: number };

type LayerProps = {
  children: ReactNode;
  enter: Offset;
  exit: Offset;
  motion: MotionName;
  /** Faux au premier affichage : le contenu est posé, pas animé. */
  animateIn: boolean;
  leaving: boolean;
  onGone: () => void;
  style?: StyleProp<ViewStyle>;
};

/** Une couche qui entre puis sort avec décalage, échelle et flou (recette « blur morph » du KP Kit). */
function Layer({ children, enter, exit, motion, animateIn, leaving, onGone, style }: LayerProps) {
  const reduced = useReducedMotion();
  const shown = useSharedValue(animateIn ? 0 : 1);
  const out = useSharedValue(0);

  useEffect(() => {
    if (animateIn) shown.value = animateTo(1, motion, reduced);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!leaving) return;
    out.value = animateTo(1, motion, reduced, (finished) => {
      'worklet';
      if (finished) scheduleOnRN(onGone);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);

  const animated = useAnimatedStyle(() => {
    const a = 1 - shown.value;
    const b = out.value;
    const opacity = Math.max(0, Math.min(1, shown.value)) * Math.max(0, 1 - b);
    if (reduced) return { opacity };
    const blur = Math.max(0, a * (enter.blur ?? 0) + b * (exit.blur ?? 0));
    return {
      opacity,
      transform: [
        { translateX: a * (enter.x ?? 0) + b * (exit.x ?? 0) },
        { translateY: a * (enter.y ?? 0) + b * (exit.y ?? 0) },
        { scale: 1 + a * ((enter.scale ?? 1) - 1) + b * ((exit.scale ?? 1) - 1) },
      ],
      filter: blur > 0.05 ? [{ blur }] : [],
    };
  });

  return (
    <Animated.View
      pointerEvents={leaving ? 'none' : 'box-none'}
      accessibilityElementsHidden={leaving}
      importantForAccessibility={leaving ? 'no-hide-descendants' : 'auto'}
      style={[styles.bleed, StyleSheet.flatten(style)?.flex ? styles.fill : null, leaving && styles.leaving, animated]}
    >
      <View style={style} pointerEvents="box-none">{children}</View>
    </Animated.View>
  );
}

/** Sur Android, un filtre même vide rogne la vue : cette marge, sans effet sur la mise en page, laisse passer les ombres. */
export const SHADOW_ROOM = 40;
const styles = StyleSheet.create({
  bleed: { margin: -SHADOW_ROOM, padding: SHADOW_ROOM },
  fill: { flex: 1 },
  leaving: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
});

type SwapProps = {
  /** Change d'identité → l'ancien contenu sort, le nouveau entre. */
  id: string | number;
  children: ReactNode;
  enter?: Offset;
  exit?: Offset;
  motion?: MotionName;
  style?: StyleProp<ViewStyle>;
  layerStyle?: StyleProp<ViewStyle>;
  /** Anime aussi la première apparition. */
  initial?: boolean;
};

type Item = { key: string; id: string | number; node: ReactNode; leaving: boolean; fresh: boolean; exit: Offset };

/** Équivalent d'AnimatePresence mode="popLayout" : le sortant ne pousse plus la mise en page. */
export function Swap({ id, children, enter = { y: 8, blur: 3 }, exit = { y: -8, blur: 3 }, motion = 'easeSnappy', style, layerStyle, initial = false }: SwapProps) {
  const counter = useRef(0);
  const [items, setItems] = useState<Item[]>([{ key: '0', id, node: null, leaving: false, fresh: initial, exit }]);
  const live = items.find((i) => !i.leaving);
  const lastNode = useRef<ReactNode>(children);

  if (!live || live.id !== id) {
    counter.current += 1;
    const previous = lastNode.current;
    setItems([
      ...items.map((i) => (i.leaving ? i : { ...i, leaving: true, node: previous, exit })),
      { key: String(counter.current), id, node: null, leaving: false, fresh: true, exit },
    ]);
  }
  useEffect(() => {
    lastNode.current = children;
  });

  return (
    <View style={style}>
      {items.map((i) => (
        <Layer
          key={i.key}
          enter={enter}
          exit={i.exit}
          motion={motion}
          animateIn={i.fresh}
          leaving={i.leaving}
          style={layerStyle}
          onGone={() => setItems((all) => all.filter((x) => x.key !== i.key))}
        >
          {i.leaving ? i.node : children}
        </Layer>
      ))}
    </View>
  );
}

type PresenceProps = { visible: boolean; children: ReactNode; enter: Offset; exit: Offset; motion?: MotionName; style?: StyleProp<ViewStyle> };

/** Montre ou retire un élément avec son entrée et sa sortie. */
export function Presence({ visible, children, enter, exit, motion = 'snappy', style }: PresenceProps) {
  const [state, setState] = useState({ mounted: visible, leaving: false, turn: 0 });
  const [kept, setKept] = useState<ReactNode>(children);
  if (visible && kept !== children) setKept(children);
  if (visible && (!state.mounted || state.leaving)) setState({ mounted: true, leaving: false, turn: state.turn + 1 });
  if (!visible && state.mounted && !state.leaving) setState({ ...state, leaving: true });
  if (!state.mounted) return null;
  return (
    <View style={style} pointerEvents="box-none">
      <Layer key={state.turn} enter={enter} exit={exit} motion={motion} animateIn leaving={state.leaving} onGone={() => setState((s) => (s.leaving ? { ...s, mounted: false, leaving: false } : s))}>
        {visible ? children : kept}
      </Layer>
    </View>
  );
}
