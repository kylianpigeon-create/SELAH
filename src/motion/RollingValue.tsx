import { useRef } from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import { useLineHeight } from '@/theme/useLineHeight';
import { Swap } from './Swap';

const STATIC = /[\s.,:%h]/;

/** Chiffres qui roulent un par un, avec flou vertical : la signature du KP Kit. */
export function RollingValue({ value, style }: { value: string; style?: StyleProp<TextStyle> }) {
  const previous = useRef(value);
  const direction = useRef<1 | -1>(1);
  if (previous.current !== value) {
    const a = parseFloat(previous.current.replace(/[^0-9.]/g, ''));
    const b = parseFloat(value.replace(/[^0-9.]/g, ''));
    direction.current = b < a ? -1 : 1;
    previous.current = value;
  }
  const d = direction.current;
  const room = useLineHeight(style);
  const text = [style, room, styles.tabular];
  return (
    <View style={styles.row} accessible accessibilityLabel={value}>
      {value.split('').map((char, i) =>
        STATIC.test(char) ? (
          <Text key={`s${i}`} style={text}>{char === ' ' ? '\u00A0' : char}</Text>
        ) : (
          <Swap key={`c${i}`} id={char} enter={{ y: d * 11, blur: 4 }} exit={{ y: -d * 11, blur: 4 }} motion="easeRoll">
            <Text style={text}>{char}</Text>
          </Swap>
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row' }, tabular: { fontVariant: ['tabular-nums'] } });
