import { useEffect, useRef } from 'react';
import Animated, { useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming, Easing } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { Icon } from '@/components/Icon';
import { color } from '@/theme';
import { animateTo } from './presets';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const CHECK_LENGTH = 23;

/** Coche tracée d'un trait (pathLength 0 → 1, 200 ms). */
export function DrawnCheck({ size = 18, tint = color.text, width = 2.25 }: { size?: number; tint?: string; width?: number }) {
  const reduced = useReducedMotion();
  const drawn = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    drawn.value = animateTo(1, 'easeSnappy', reduced);
  }, [drawn, reduced]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: CHECK_LENGTH * (1 - drawn.value) }));
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <AnimatedPath d="M4 12L9 17L20 6" stroke={tint} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={[CHECK_LENGTH, CHECK_LENGTH]} animatedProps={props} />
    </Svg>
  );
}

/** Cœur qui rebondit quand il se remplit (0.55 → 1), à peine quand il se vide (0.9 → 1). */
export function HeartMark({ on, size = 20 }: { on: boolean; size?: number }) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduced) return;
    scale.value = on ? 0.55 : 0.9;
    scale.value = animateTo(1, 'bouncy', false);
  }, [on, reduced, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={style}>
      <Icon name={on ? 'heartFilled' : 'heart'} size={size} />
    </Animated.View>
  );
}

/** Cloche qui se balance une fois (0, −18, 16, −10, 6, 0 degrés). */
export function SwingingBell({ size = 20 }: { size?: number }) {
  const reduced = useReducedMotion();
  const angle = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    const step = (to: number) => withTiming(to, { duration: 110, easing: Easing.inOut(Easing.ease) });
    angle.value = withSequence(step(-18), step(16), step(-10), step(6), step(0));
  }, [angle, reduced]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.value}deg` }], transformOrigin: 'top' }));
  return (
    <Animated.View style={style}>
      <Icon name="bell" size={size} />
    </Animated.View>
  );
}
