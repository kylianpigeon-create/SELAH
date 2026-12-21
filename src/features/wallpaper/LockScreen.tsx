import type { ReactNode } from 'react';
import { Dimensions, Image, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { useLang } from '@/i18n';
import type { Entry, Fit, Look } from '@/services/lockWallpaper';
import { color, radius, shadow, type } from '@/theme';

const screen = Dimensions.get('screen');
export const SCREEN = { width: Math.min(screen.width, screen.height), height: Math.max(screen.width, screen.height) };
export const MARGIN = 32;
/** Repères seulement : chaque marque place l'horloge et les raccourcis à sa façon. */
export const CLOCK_TOP = Math.round(SCREEN.height * 0.062);
export const CLOCK_BOTTOM = Math.round(SCREEN.height * 0.303);
export const SHORTCUTS_TOP = Math.round(SCREEN.height * 0.782);

const LINE_HEIGHT = 1.4;
/** Un peu de marge du côté libre : une ligne pleine ne doit pas se couper une seconde fois. */
const SLACK = { left: { marginRight: -12 }, center: { marginHorizontal: -12 }, right: { marginLeft: -12 } };

/** Le verset tel qu'Android le dessinera : mêmes lignes, police et interligne que LockWallpaper.kt. */
export function VerseBlock({ look, fit, entry }: { look: Look; fit: Fit; entry: Entry }) {
  const ink = { color: look.tone === 'light' ? color.onInverse : color.text, textAlign: look.align };
  return (
    <>
      <Text allowFontScaling={false} style={[type.verse, ink, SLACK[look.align], { fontSize: fit.fontSize, lineHeight: fit.fontSize * LINE_HEIGHT }]}>{fit.lines.join('\n')}</Text>
      <Text allowFontScaling={false} style={[type.detailStrong, ink, s.reference]}>{entry.reference}</Text>
    </>
  );
}

/** Écran de verrouillage factice, à la taille réelle de l'écran. */
export function LockScreen({ look, fit, dim, children }: { look: Look; fit: Fit; dim?: boolean; children: ReactNode }) {
  const lang = useLang();
  const now = new Date();
  const light = look.tone === 'light';
  // Android assombrit lui aussi l'horloge sur une photo claire.
  const ink = { color: light ? color.onInverse : color.text };
  return (
    <View style={s.screen}>
      <Image source={{ uri: look.photo }} style={s.photo} fadeDuration={0} />
      <View style={[s.photo, { backgroundColor: light ? color.inverse : color.surface, opacity: fit.veil }]} />
      <View style={[s.clock, dim && s.dim]}>
        <Text allowFontScaling={false} style={[type.body, ink]}>{now.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</Text>
        <Text allowFontScaling={false} style={[type.detailStrong, ink, s.time]}>{`${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`}</Text>
      </View>
      {(['flashlight', 'camera'] as const).map((name, i) => (
        <View key={name} style={[s.shortcut, i ? { right: MARGIN } : { left: MARGIN }]}>
          <View style={s.shortcutFill} />
          <Icon name={name} size={22} tint={color.onInverse} />
        </View>
      ))}
      {children}
    </View>
  );
}

/** Le même écran, réduit. Une vraie réduction : les lignes se coupent aux mêmes mots. */
export function LockPreview({ look, fit, entry, height, label }: { look: Look; fit: Fit; entry: Entry; height: number; label: string }) {
  const k = height / SCREEN.height;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={[s.frame, { width: SCREEN.width * k, height }]}>
      <View style={[s.clip, { width: SCREEN.width * k, height }]}>
        <View style={{ width: SCREEN.width, height: SCREEN.height, transform: [{ scale: k }], transformOrigin: 'top left' }}>
          <LockScreen look={look} fit={fit}>
            <View style={{ position: 'absolute', left: MARGIN, right: MARGIN, top: fit.top }}>
              <VerseBlock look={look} fit={fit} entry={entry} />
            </View>
          </LockScreen>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { width: SCREEN.width, height: SCREEN.height, backgroundColor: color.inverse, overflow: 'hidden' },
  photo: { position: 'absolute', top: 0, left: 0, width: SCREEN.width, height: SCREEN.height },
  clock: { position: 'absolute', top: Math.round(SCREEN.height * 0.109), left: 0, right: 0, alignItems: 'center' },
  dim: { opacity: 0.6 },
  time: { fontSize: 88, lineHeight: 97, letterSpacing: -2.6 },
  shortcut: { position: 'absolute', top: Math.round(SCREEN.height * 0.891), width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  shortcutFill: { position: 'absolute', top: 0, left: 0, width: 52, height: 52, borderRadius: 26, backgroundColor: color.inverse, opacity: 0.45 },
  reference: { marginTop: 8, fontSize: 14, lineHeight: 20 },
  frame: { alignSelf: 'center', borderRadius: radius.lg, ...shadow.card },
  clip: { borderRadius: radius.lg, overflow: 'hidden' },
});
