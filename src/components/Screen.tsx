import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@/i18n';
import { color, space, TAB_BAR_HEIGHT } from '@/theme';
import { IconButton, Txt } from './ui';

type Props = {
  title?: string;
  back?: boolean;
  right?: ReactNode;
  /** Laisse la place à la barre d'onglets flottante. */
  tabs?: boolean;
  /** Action posée en bas, au-dessus de la barre système. */
  footer?: ReactNode;
  children: ReactNode;
};

export function Screen({ title, back, right, tabs, footer, children }: Props) {
  const insets = useSafeAreaInsets();
  const t = useT();
  const router = useRouter();
  const bottom = Math.max(insets.bottom, space.lg);
  return (
    <View style={s.root}>
      <ScrollView
        contentContainerStyle={[s.content, { paddingTop: insets.top + space.sm, paddingBottom: tabs ? bottom + TAB_BAR_HEIGHT + space.xl : footer ? space.lg : bottom + space.sm }]}
        showsVerticalScrollIndicator={false}
      >
        {title || back || right ? (
          <View style={s.header}>
            {back ? <IconButton icon="back" label={t.common.back} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} /> : null}
            <Txt as={back ? 'page' : 'display'} accessibilityRole="header" style={s.title}>{title}</Txt>
            {right}
          </View>
        ) : null}
        {children}
      </ScrollView>
      {footer ? <View style={[s.footer, { paddingBottom: bottom }]}>{footer}</View> : null}
      {/* Le contenu qui défile ne passe pas sous l'heure du téléphone. */}
      <View style={[s.statusBar, { height: insets.top }]} pointerEvents="none" />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.canvas },
  content: { paddingHorizontal: space.lg, gap: space.lg, flexGrow: 1, maxWidth: 640, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 },
  title: { flex: 1 },
  footer: { paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.xs, maxWidth: 640, width: '100%', alignSelf: 'center' },
  statusBar: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: color.canvas },
});
