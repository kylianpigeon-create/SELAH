import { Easing, withSpring, withTiming, type WithSpringConfig, type WithTimingConfig } from 'react-native-reanimated';

/**
 * Motion de KP KIT, repris de motion-demo/src/motion/MotionSystemContext.tsx.
 * Mêmes ressorts et mêmes courbes, exprimés pour Reanimated.
 */
const spring = (stiffness: number, damping: number, mass: number): WithSpringConfig => ({ stiffness, damping, mass });

export const springs = {
  /** Pastilles qui glissent, listes, bulles. */
  snappy: spring(520, 36, 0.85),
  /** Tout ce qui répond au doigt. */
  tactile: spring(600, 30, 0.75),
  /** Petits rebonds : cœur, point de choix. */
  bouncy: spring(460, 22, 0.8),
  /** Progression. */
  gentle: spring(340, 32, 1),
} as const;

export const eases = {
  snappy: { duration: 200, easing: Easing.bezier(0.2, 0, 0, 1) },
  smooth: { duration: 320, easing: Easing.bezier(0.22, 1, 0.36, 1) },
  roll: { duration: 240, easing: Easing.bezier(0.22, 1, 0.36, 1) },
} satisfies Record<string, WithTimingConfig>;

const REDUCED: WithTimingConfig = { duration: 140, easing: Easing.bezier(0.2, 0, 0, 1) };

export type MotionName = keyof typeof springs | 'easeSnappy' | 'easeSmooth' | 'easeRoll';

/** Anime vers `to` avec le réglage nommé. En mouvement réduit : fondu court, sans ressort. */
export function animateTo(to: number, name: MotionName, reduced: boolean, done?: (finished?: boolean) => void) {
  'worklet';
  if (reduced) return withTiming(to, REDUCED, done);
  if (name === 'easeSnappy') return withTiming(to, eases.snappy, done);
  if (name === 'easeSmooth') return withTiming(to, eases.smooth, done);
  if (name === 'easeRoll') return withTiming(to, eases.roll, done);
  return withSpring(to, springs[name], done);
}
