import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { animateTo } from './presets';
import { SHADOW_ROOM } from './Swap';

/** Ouvre en hauteur avec un flou qui se dissipe (accordéon du KP Kit). */
export function Collapse({ open, children }: { open: boolean; children: ReactNode }) {
  const reduced = useReducedMotion();
  const [height, setHeight] = useState(0);
  const progress = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    progress.value = animateTo(open ? 1 : 0, 'easeSmooth', reduced);
  }, [open, progress, reduced]);
  const style = useAnimatedStyle(() => {
    const blur = reduced ? 0 : (1 - progress.value) * 3;
    return { height: height * progress.value + SHADOW_ROOM, opacity: progress.value, filter: blur > 0.05 ? [{ blur }] : [] };
  });
  return (
    <Animated.View style={[styles.bleed, style]} pointerEvents={open ? 'box-none' : 'none'} importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}>
      <View style={styles.content} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
        {children}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({ bleed: { marginHorizontal: -SHADOW_ROOM, marginBottom: -SHADOW_ROOM }, content: { position: 'absolute', left: SHADOW_ROOM, right: SHADOW_ROOM, top: 0 } });
