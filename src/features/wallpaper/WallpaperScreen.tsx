import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { EmptyCard } from '@/components/EmptyCard';
import { Screen } from '@/components/Screen';
import { useToast } from '@/components/Toast';
import { Button, ListRow, Rows, Txt } from '@/components/ui';
import { localDate } from '@/domain/schedule';
import { useT } from '@/i18n';
import { choosePhoto, fitVerse, readWallpaper, saveWallpaper, selahPhoto, stopWallpaper, upcomingVerses, type Look } from '@/services/lockWallpaper';
import { color, space } from '@/theme';
import { LockPreview } from './LockScreen';
import { firstLook } from './look';

const PREVIEW = 336;

export function WallpaperScreen() {
  const t = useT();
  const w = t.wallpaper;
  const router = useRouter();
  const show = useToast((x) => x.show);
  const [status, setStatus] = useState(readWallpaper);
  const [sample, setSample] = useState<Look | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const read = useCallback(() => setStatus(readWallpaper()), []);
  useFocusEffect(read);
  useEffect(() => {
    // Le fond a pu être changé dans les réglages du téléphone.
    const sub = AppState.addEventListener('change', (state) => state === 'active' && read());
    return () => sub.remove();
  }, [read]);

  const run = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      await work();
    } catch (e) {
      console.warn(e);
      setFailed(true);
    }
    setBusy(false);
  };
  const place = (photo: string | null, source: Look['source']) => {
    if (photo) router.push({ pathname: '/settings/wallpaper/place', params: { photo, source } });
  };
  const pick = () => run(async () => place(await choosePhoto(), 'photo'));
  const landscape = () => run(async () => place(await selahPhoto(), 'selah'));
  const stop = () => run(async () => {
    await stopWallpaper();
    setSample(null);
    read();
    show({ text: w.stopped, mark: 'check' });
  });
  const restore = () => run(async () => {
    if (!status) return;
    const { entries, replaced, ...look } = status;
    await saveWallpaper(look, upcomingVerses(entries));
    read();
    show({ text: w.done, mark: 'check' });
  });

  // Avant l'activation, l'aperçu montre le paysage de SELAH.
  useEffect(() => {
    if (status || sample) return;
    selahPhoto().then((photo) => setSample(firstLook(photo, 'selah'))).catch((e) => console.warn(e));
  }, [status, sample]);

  const look = status ?? sample;
  const entries = status?.entries ?? (look ? upcomingVerses() : []);
  const entry = entries.find((e) => e.date === localDate(new Date())) ?? entries[0];
  const preview = look && entry ? <LockPreview look={look} fit={fitVerse(look, entry.text)} entry={entry} height={PREVIEW} label={w.preview(entry.reference)} /> : <View style={s.empty} />;
  const error = failed ? <Txt as="detail" accessibilityRole="alert" style={s.center}>{w.error}</Txt> : null;

  if (!status) {
    return (
      <Screen title={w.title} back footer={<>{error}<Button label={w.pick} onPress={pick} /><Button kind="ghost" label={w.landscape} onPress={landscape} /></>}>
        {preview}
        <View style={s.text}>
          <Txt as="page">{w.headline}</Txt>
          <Txt tint={color.secondary}>{w.intro}</Txt>
          <Txt as="detailStrong">{w.warning}</Txt>
        </View>
      </Screen>
    );
  }
  const rows = (
    <Rows>
      {[
        <ListRow key="p" title={w.photo} value={w.sources[status.source]} onPress={pick} />,
        status.source === 'photo' ? <ListRow key="l" title={w.landscape} onPress={landscape} /> : null,
        <ListRow key="t" title={w.text} value={`${w.sizes[status.size]}, ${w.aligns[status.align].toLowerCase()}`} onPress={() => router.push('/settings/wallpaper/place')} />,
      ]}
    </Rows>
  );
  if (status.replaced) {
    return (
      <Screen title={w.title} back>
        <EmptyCard title={w.replacedTitle} text={w.replacedText} action={w.restore} onPress={restore} />
        {error}
        {rows}
        <Button kind="ghost" label={w.stop} onPress={stop} />
      </Screen>
    );
  }
  return (
    <Screen title={w.title} back footer={<>{error}<Button label={w.move} onPress={() => router.push('/settings/wallpaper/place')} /><Button kind="ghost" label={w.stop} onPress={stop} /></>}>
      {preview}
      {rows}
      <Txt as="detail" tint={color.secondary} style={s.note}>{w.note}</Txt>
    </Screen>
  );
}

const s = StyleSheet.create({
  empty: { height: PREVIEW },
  text: { gap: space.sm, paddingHorizontal: space.sm },
  note: { paddingHorizontal: space.sm },
  center: { textAlign: 'center', paddingBottom: space.xs },
});
