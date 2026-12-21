import { useRef, useState, type ComponentRef } from 'react';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { Segmented } from '@/components/choices';
import { Screen } from '@/components/Screen';
import { Button, Txt } from '@/components/ui';
import { VerseCard, type CardBackground } from '@/components/VerseCard';
import * as content from '@/database/content';
import { CARD, CARD_WIDTH, cardText, type CardFormat } from '@/domain/verseCard';
import type { PassageRef } from '@/domain/types';
import { useLang, useT } from '@/i18n';
import { Press } from '@/motion/Press';
import { Swap } from '@/motion/Swap';
import { CAPTURE_WIDTH, shareCard } from '@/services/shareCard';
import { useApp } from '@/stores/app';
import { color, radius, shadow, space } from '@/theme';

const TEXT_LIMIT = 700;
const PREVIEW_HEIGHT = 336;
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

export function ShareScreen({ passage }: { passage: PassageRef }) {
  const t = useT();
  const lang = useLang();
  const translationId = useApp((x) => x.settings.translationId);
  const translation = content.translations().find((x) => x.id === translationId)?.name ?? '';
  const [rows] = useState(() => {
    const all = content.verses(passage, translationId);
    const numbered = all.filter((r) => r.verse > 0);
    return numbered.length ? numbered : all;
  });
  const [picked, setPicked] = useState(0);
  const [format, setFormat] = useState<CardFormat>('post');
  const [background, setBackground] = useState<CardBackground>('color');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const card = useRef<ComponentRef<typeof View>>(null);
  const ready = useRef<CardBackground | null>(null);

  const row = rows[picked];
  const text = cardText(row.text, row.layout);
  const reference = content.reference(row, translationId, lang);
  const look = { text, reference, translation, format, background };

  const shareImage = async () => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      for (let i = 0; ready.current !== background && i < 40; i++) await pause(50);
      if (ready.current !== background) throw new Error('Image de la carte non chargée');
      await shareCard(card, CARD[format].height / CARD_WIDTH, reference);
    } catch (e) {
      console.warn(e);
      setFailed(true);
    }
    setBusy(false);
  };
  const shareText = () => {
    const full = content.verses(passage, translationId).map((r) => r.text).join(' ');
    const cut = full.length > TEXT_LIMIT ? `${full.slice(0, full.lastIndexOf(' ', TEXT_LIMIT))}…` : full;
    Share.share({ message: `${cut}\n\n${content.reference(passage, translationId, lang)}, ${translation}` }).catch(() => {});
  };

  return (
    <View style={s.root}>
      {/* L'image partagée : la même carte, en 1080 px de large, hors de l'écran. */}
      <View style={s.stage} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View ref={card} collapsable={false}>
          <VerseCard key={background} {...look} width={CAPTURE_WIDTH} onReady={() => { ready.current = background; }} />
        </View>
      </View>
      <Screen
        title={t.share.title}
        back
        footer={
          <>
            {failed ? <Txt as="detail" accessibilityRole="alert" style={s.error}>{t.share.error}</Txt> : null}
            <Button label={t.share.image} onPress={shareImage} />
            <Button kind="ghost" label={t.share.text} onPress={shareText} />
          </>
        }
      >
        <View accessible accessibilityRole="image" accessibilityLabel={t.share.card(reference, text)}>
          <Swap id={`${format}-${background}`} style={s.preview} layerStyle={s.center} enter={{ scale: 0.97, blur: 3 }} exit={{ scale: 0.97, blur: 3 }}>
            <View style={s.frame}>
              <VerseCard {...look} width={(PREVIEW_HEIGHT * CARD_WIDTH) / CARD[format].height} style={s.rounded} />
            </View>
          </Swap>
        </View>
        {rows.length > 1 ? (
          <View style={s.verses} accessibilityRole="radiogroup" accessibilityLabel={t.share.verse}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips} style={s.scroller}>
              <Txt as="detail" tint={color.secondary} style={s.label}>{t.share.verse}</Txt>
              {rows.map((r, i) => {
                const on = i === picked;
                return (
                  <Press key={r.start} scaleTo={0.88} onPress={() => setPicked(i)} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={content.reference(r, translationId, lang)} style={[s.chip, on && s.chipOn]}>
                    <Txt as="detailStrong" tint={on ? color.onInverse : color.text}>{String(r.verse)}</Txt>
                  </Press>
                );
              })}
            </ScrollView>
          </View>
        ) : null}
        <View accessibilityLabel={t.share.format}>
          <Segmented value={format} onChange={setFormat} options={(['post', 'story'] as const).map((x) => ({ value: x, label: t.share.formats[x] }))} />
        </View>
        <View accessibilityLabel={t.share.background}>
          <Segmented value={background} onChange={setBackground} options={(['color', 'white'] as const).map((x) => ({ value: x, label: t.share.backgrounds[x] }))} />
        </View>
      </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  stage: { position: 'absolute', left: -4000, top: 0 },
  preview: { height: PREVIEW_HEIGHT },
  center: { alignItems: 'center' },
  // L'ombre et le filet sont ceux de l'écran, ils ne partent pas dans l'image.
  frame: { borderRadius: radius.lg, ...shadow.card },
  rounded: { borderRadius: radius.lg, borderWidth: 1, borderColor: color.hairline },
  verses: { backgroundColor: color.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: color.hairline, padding: 10, ...shadow.card },
  scroller: { borderRadius: radius.md },
  chips: { gap: space.xs, alignItems: 'center', flexGrow: 1 },
  label: { marginRight: space.sm },
  chip: { minWidth: 44, height: 44, paddingHorizontal: space.sm, borderRadius: radius.md, backgroundColor: color.subtle, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: color.inverse },
  error: { textAlign: 'center', paddingBottom: space.xs },
});
