import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextProps, type ViewStyle } from 'react-native';
import { typeset } from '@/i18n';
import { Press } from '@/motion/Press';
import { DrawnCheck, HeartMark } from '@/motion/marks';
import { Swap } from '@/motion/Swap';
import { color, radius, shadow, space, type, type TypeName } from '@/theme';
import { useLineHeight } from '@/theme/useLineHeight';
import { Icon, type IconName } from './Icon';

export function Txt({ as = 'body', tint, style, children, ...rest }: TextProps & { as?: TypeName; tint?: string }) {
  const room = useLineHeight(type[as]);
  return (
    <Text {...rest} style={[type[as], room, tint ? { color: tint } : null, style]}>
      {typeof children === 'string' ? typeset(children) : children}
    </Text>
  );
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'outline' | 'ghost';
  /** Affiche une coche tracée devant le libellé. */
  checked?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Le libellé se transforme sur place quand il change (« Marquer comme lu » → « Lu »). */
export function Button({ label, onPress, kind = 'primary', checked = false, disabled, style }: ButtonProps) {
  const tint = kind === 'primary' ? color.onInverse : kind === 'ghost' ? color.secondary : color.text;
  return (
    <Press onPress={onPress} disabled={disabled} accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} style={[s.button, s[kind], disabled && s.disabled, style]}>
      <Swap id={label} layerStyle={s.buttonRow}>
        {checked ? <DrawnCheck tint={tint} /> : null}
        <Txt as="label" tint={tint} style={s.center}>{label}</Txt>
      </Swap>
    </Press>
  );
}

export function IconButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Press scaleTo={0.88} hitSlop={4} onPress={onPress} accessibilityLabel={label} style={s.iconButton}>
      <Icon name={icon} />
    </Press>
  );
}

export function HeartButton({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  return (
    <Press scaleTo={0.88} hitSlop={4} onPress={onPress} accessibilityLabel={label} accessibilityState={{ selected: on }} style={s.iconButton}>
      <HeartMark on={on} />
    </Press>
  );
}

export function Card({ children, padding = space.lg, gap = 0, style }: { children: ReactNode; padding?: number; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, { padding, gap }, style]}>{children}</View>;
}

export function SectionTitle({ children }: { children: string }) {
  return <Txt as="card" accessibilityRole="header" style={s.section}>{children}</Txt>;
}

export function Divider() {
  return <View style={s.divider} />;
}

export function Rows({ children }: { children: ReactNode[] }) {
  const list = children.filter(Boolean);
  return (
    <Card padding={10}>
      {list.map((c, i) => (
        <View key={i}>
          {i > 0 ? <Divider /> : null}
          {c}
        </View>
      ))}
    </Card>
  );
}

export function ListRow({ title, detail, value, onPress }: { title: string; detail?: string; value?: string; onPress: () => void }) {
  return (
    <Press scaleTo={0.98} onPress={onPress} accessibilityLabel={[title, value ?? detail].filter(Boolean).join(', ')} style={s.listRow}>
      <View style={s.flex}>
        <Txt as="label">{title}</Txt>
        {detail ? <Txt as="detail" tint={color.secondary}>{detail}</Txt> : null}
      </View>
      {value ? <Txt as="detail" tint={color.secondary} numberOfLines={1} style={s.value}>{value}</Txt> : null}
      <Icon name="next" size={18} tint={color.secondary} />
    </Press>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  center: { textAlign: 'center' },
  button: { minHeight: 52, borderRadius: radius.full, paddingHorizontal: space.xl, paddingVertical: space.md, alignItems: 'center', justifyContent: 'center' },
  buttonRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
  primary: { backgroundColor: color.inverse },
  secondary: { backgroundColor: color.subtle },
  outline: { backgroundColor: color.surface, borderWidth: 1, borderColor: color.hairline, ...shadow.pill },
  ghost: {},
  disabled: { opacity: 0.4 },
  iconButton: { width: 44, height: 44, borderRadius: radius.full, backgroundColor: color.surface, borderWidth: 1, borderColor: color.hairline, alignItems: 'center', justifyContent: 'center', ...shadow.pill },
  card: { backgroundColor: color.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: color.hairline, ...shadow.card },
  section: { paddingTop: space.md, paddingHorizontal: space.sm },
  divider: { height: 1, backgroundColor: color.hairline },
  listRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, paddingHorizontal: space.sm },
  value: { flexShrink: 1, maxWidth: '55%', textAlign: 'right' },
});
