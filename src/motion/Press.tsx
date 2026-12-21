import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { animateTo } from './presets';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, 'style' | 'children'> & {
  /** Échelle à l'appui : 0.96 bouton, 0.88 bouton rond, 0.98 carte. */
  scaleTo?: number;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

export function Press({ scaleTo = 0.96, style, onPressIn, onPressOut, children, ...rest }: Props) {
  const reduced = useReducedMotion();
  const pressed = useSharedValue(0);
  const animated = useAnimatedStyle(() =>
    reduced ? { opacity: 1 - 0.25 * pressed.value } : { transform: [{ scale: 1 + (scaleTo - 1) * pressed.value }] },
  );
  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      onPressIn={(e) => {
        pressed.value = animateTo(1, 'tactile', reduced);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        pressed.value = animateTo(0, 'tactile', reduced);
        onPressOut?.(e);
      }}
      style={[style, animated]}
    >
      {children}
    </AnimatedPressable>
  );
}
