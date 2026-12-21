import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, StyleSheet, View } from 'react-native';
import { OptionGroup } from '@/components/choices';
import { EmptyCard } from '@/components/EmptyCard';
import { Screen } from '@/components/Screen';
import { DEFAULT_INTERVAL, IntervalPicker, TimeRows, type Interval } from '@/components/time';
import { useToast } from '@/components/Toast';
import { Badge, Button, Card, ListRow, Rows, SectionTitle, Txt } from '@/components/ui';
import * as content from '@/database/content';
import * as user from '@/database/user';
import { hourlySlots, normalizeSlots, readInterval } from '@/domain/schedule';
import { MODES, SUPPORT_LEVELS, type Lang, type Mode } from '@/domain/types';
import { formatTime, useLang, useT } from '@/i18n';
import { Swap } from '@/motion/Swap';
import { useData } from '@/services/hooks';
import { APP_ICONS, canChangeIcon, changeIcon, readIcon, type AppIcon } from '@/services/appIcon';
import { canSetWallpaper, readWallpaper } from '@/services/lockWallpaper';
import { disableReminders, enableReminders, isAllowed, syncReminders } from '@/services/reminders';
import { pathProgress, switchMode } from '@/services/today';
import { useApp } from '@/stores/app';
import { color, space } from '@/theme';

/** Adresse du dépôt public. Vide tant qu'il n'est pas ouvert : la ligne « Code source » reste masquée. */
const SOURCE_URL = '';

const useTimes = () => {
  const lang = useLang();
  const t = useT();
  return (slots: string[]) => (slots.length > 2 ? t.rhythm.count(slots.length) : slots.map((x) => formatTime(x, lang)).join(', '));
};

export function SettingsScreen() {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const times = useTimes();
  const s = useApp((x) => x.settings);
  const [icon, setIcon] = useState(readIcon);
  const [wallpaper, setWallpaper] = useState(readWallpaper);
  useFocusEffect(useCallback(() => {
    setIcon(readIcon());
    setWallpaper(readWallpaper());
  }, []));
  const path = useData((x) => (x.mode === 'stories' || x.mode === 'themes' ? content.path(user.modeState(x.mode).pathId, lang) : null), [lang]);
  return (
    <Screen title={t.settings.title} back>
      <SectionTitle>{t.settings.mine}</SectionTitle>
      <Rows>
        {[
          <ListRow key="m" title={t.settings.mode} value={path?.title ?? t.modes[s.mode].title} onPress={() => router.push('/settings/mode')} />,
          <ListRow key="r" title={t.settings.rhythm} value={t.rhythm.count(s.slotTimes.length)} onPress={() => router.push('/settings/rhythm')} />,
          <ListRow key="s" title={t.settings.support} value={t.support[s.supportLevel].title} onPress={() => router.push('/settings/support')} />,
          <ListRow key="n" title={t.settings.reminder} value={s.remindersEnabled ? times(s.slotTimes) : t.settings.off} onPress={() => router.push('/settings/reminder')} />,
        ]}
      </Rows>
      <SectionTitle>{t.settings.reading}</SectionTitle>
      <Rows>
        {[
          <ListRow key="l" title={t.settings.language} value={t.settings.languages[s.appLang]} onPress={() => router.push('/settings/language')} />,
          <ListRow key="t" title={t.settings.translation} value={content.translations().find((x) => x.id === s.translationId)?.name} onPress={() => router.push('/settings/translation')} />,
        ]}
      </Rows>
      {canChangeIcon ? (
        <>
          <SectionTitle>{t.settings.theme}</SectionTitle>
          <Rows>
            {[
              <ListRow key="i" title={t.settings.icon} value={t.settings.icons[icon]} onPress={() => router.push('/settings/icon')} />,
              canSetWallpaper ? <ListRow key="w" title={t.wallpaper.title} value={!wallpaper ? t.wallpaper.off : wallpaper.replaced ? t.wallpaper.replacedShort : t.wallpaper.on} onPress={() => router.push('/settings/wallpaper')} /> : null,
            ]}
          </Rows>
        </>
      ) : null}
      <SectionTitle>{t.settings.about}</SectionTitle>
      <Rows>
        {[
          <ListRow key="s" title={t.settings.sources} onPress={() => router.push('/settings/sources')} />,
          SOURCE_URL ? <ListRow key="c" title={t.settings.code} onPress={() => Linking.openURL(SOURCE_URL)} /> : null,
        ]}
      </Rows>
      <Txt as="detail" tint={color.secondary} style={st.credit}>{t.settings.credit}</Txt>
    </Screen>
  );
}

export function ModeScreen() {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const current = useApp((x) => x.settings.mode);
  const [mode, setMode] = useState<Mode>(current);
  const all = useData(() => content.paths(lang).map(pathProgress), [lang]);
  const firstOpen = (kind: 'story' | 'theme') => (all.find((p) => p.path.kind === kind && p.next) ?? all.find((p) => p.path.kind === kind))?.path.id ?? '';
  const [paths, setPaths] = useState(() => {
    const pick = (m: 'stories' | 'themes', kind: 'story' | 'theme') => {
      const id = user.modeState(m).pathId;
      return id && all.find((p) => p.path.id === id)?.next ? id : firstOpen(kind);
    };
    return { stories: pick('stories', 'story'), themes: pick('themes', 'theme') };
  });
  const followed = mode === 'stories' || mode === 'themes' ? mode : null;

  const place = (m: Mode): string => {
    const state = user.modeState(m);
    if (m === 'random') return t.modes.random.detail;
    if (m === 'stories' || m === 'themes') {
      const p = all.find((x) => x.path.id === state.pathId);
      if (!p) return t.modes[m].detail;
      return p.next ? `${p.path.title}, ${t.common.of(p.read, p.path.count)}.` : `${p.path.title} : ${t.settings.finished}.`;
    }
    if (state.cursor === null) return t.settings.notStarted;
    const chapter = content.nextChapter(state.cursor);
    if (!chapter) return t.settings.finished;
    return t.settings.at(content.reference({ start: chapter.id * 1000 + 1, end: chapter.id * 1000 + chapter.verses }, useApp.getState().settings.translationId, lang));
  };
  const apply = () => {
    switchMode(mode, followed ? paths[followed] : null);
    router.dismissTo('/');
  };
  return (
    <Screen title={t.settings.modeTitle} back footer={<Button label={t.settings.use} onPress={apply} />}>
      <Txt tint={color.secondary}>{t.settings.modeNote}</Txt>
      <OptionGroup value={mode} onChange={setMode} options={MODES.map((m) => ({ value: m, title: t.modes[m].title, detail: `${place(m)}${m === current ? ` ${t.settings.current}` : ''}` }))} />
      <Swap id={followed ?? 'none'} layerStyle={st.stack}>
        {followed ? (
          <>
            <SectionTitle>{followed === 'stories' ? t.settings.path : t.settings.pathTheme}</SectionTitle>
            <OptionGroup value={paths[followed]} onChange={(id) => setPaths((p) => ({ ...p, [followed]: id }))} options={all.filter((p) => p.path.kind === (followed === 'stories' ? 'story' : 'theme')).map((p) => ({ value: p.path.id, title: p.path.title, detail: p.next ? t.common.of(p.read, p.path.count) : t.settings.finished }))} />
          </>
        ) : null}
      </Swap>
    </Screen>
  );
}

type Rhythm = 'once' | 'twice' | 'several';

export function RhythmScreen() {
  const t = useT();
  const router = useRouter();
  const slots = useApp((x) => x.settings.slotTimes);
  const [rhythm, setRhythm] = useState<Rhythm>(slots.length === 1 ? 'once' : slots.length === 2 ? 'twice' : 'several');
  const [once, setOnce] = useState([slots[0]]);
  const [twice, setTwice] = useState(slots.length === 2 ? slots : [slots[0], '21:00']);
  const [interval, setInterval] = useState<Interval>(() => {
    const known = readInterval(slots);
    return known && [2, 3, 4].includes(known.every) ? known : DEFAULT_INTERVAL;
  });
  const save = () => {
    const next = rhythm === 'once' ? once : rhythm === 'twice' ? twice : hourlySlots(interval.every, interval.from, interval.to);
    useApp.getState().update({ slotTimes: normalizeSlots(next) });
    syncReminders().catch((e) => console.warn(e));
    router.back();
  };
  return (
    <Screen title={t.settings.rhythm} back footer={<Button label={t.common.done} onPress={save} />}>
      <OptionGroup value={rhythm} onChange={setRhythm} options={[{ value: 'once', title: t.rhythm.once, detail: t.rhythm.onceDetail }, { value: 'twice', title: t.rhythm.twice, detail: t.rhythm.twiceDetail }, { value: 'several', title: t.rhythm.several, detail: t.rhythm.severalDetail }]} />
      <Swap id={rhythm}>
        {rhythm === 'once' ? <TimeRows slots={once} onChange={setOnce} /> : rhythm === 'twice' ? <TimeRows slots={twice} onChange={setTwice} /> : <IntervalPicker value={interval} onChange={setInterval} />}
      </Swap>
    </Screen>
  );
}

export function SupportScreen() {
  const t = useT();
  const level = useApp((x) => x.settings.supportLevel);
  return (
    <Screen title={t.settings.support} back>
      <OptionGroup value={level} onChange={(supportLevel) => useApp.getState().update({ supportLevel })} options={SUPPORT_LEVELS.map((l) => ({ value: l, ...t.support[l] }))} />
    </Screen>
  );
}

export function ReminderScreen() {
  const t = useT();
  const times = useTimes();
  const { remindersEnabled, slotTimes } = useApp((x) => x.settings);
  const show = useToast((x) => x.show);
  const [allowed, setAllowed] = useState(true);
  useEffect(() => {
    // Au retour des réglages du téléphone, l'autorisation a pu changer.
    const check = () => isAllowed().then((ok) => { setAllowed(ok); if (ok) return syncReminders(); }).catch((e) => console.warn(e));
    check();
    const sub = AppState.addEventListener('change', (state) => state === 'active' && check());
    return () => sub.remove();
  }, []);
  const turnOn = async () => {
    const ok = await enableReminders();
    setAllowed(ok);
    if (ok) show({ text: t.settings.reminderOn(times(slotTimes)), mark: 'bell' });
  };
  const turnOff = async () => {
    await disableReminders();
    show({ text: t.settings.reminderOff, mark: 'check' });
  };
  const change = (next: string[]) => {
    useApp.getState().update({ slotTimes: normalizeSlots(next) });
    syncReminders().catch((e) => console.warn(e));
  };
  const denied = remindersEnabled && !allowed;
  return (
    <Screen title={t.settings.reminder} back>
      {denied ? <EmptyCard title={t.settings.deniedTitle} text={t.settings.deniedText(times(slotTimes))} action={t.settings.openSystem} onPress={() => Linking.openSettings()} /> : null}
      {slotTimes.length > 2 ? <Card gap={space.md}><Txt as="label">{t.rhythm.perDay(slotTimes.length)}</Txt><Hours slots={slotTimes} /></Card> : <TimeRows slots={slotTimes} onChange={change} />}
      {!denied ? <Txt as="detail" tint={color.secondary} style={st.note}>{t.settings.reminderNote}</Txt> : null}
      {remindersEnabled ? <Button kind={denied ? 'ghost' : 'outline'} label={t.settings.stopReminding} onPress={turnOff} /> : <Button label={t.settings.remindMe} onPress={turnOn} />}
    </Screen>
  );
}

function Hours({ slots }: { slots: string[] }) {
  const lang = useLang();
  return <View style={st.badges}>{slots.map((x) => <Badge key={x} label={formatTime(x, lang)} />)}</View>;
}

export function LanguageScreen() {
  const t = useT();
  const value = useApp((x) => x.settings.appLang);
  const change = (appLang: Lang) => {
    useApp.getState().update({ appLang });
    syncReminders().catch((e) => console.warn(e));
  };
  return (
    <Screen title={t.settings.language} back>
      <OptionGroup value={value} onChange={change} options={[{ value: 'fr', title: 'Français' }, { value: 'en', title: 'English' }]} />
    </Screen>
  );
}

const ICON_IMAGES = { color: require('../../../assets/brand/choice-color.png'), white: require('../../../assets/brand/choice-white.png') };

export function AppIconScreen() {
  const t = useT();
  const [icon, setIcon] = useState(readIcon);
  const change = (next: AppIcon) => {
    if (next === icon) return;
    changeIcon(next);
    setIcon(readIcon());
  };
  return (
    <Screen title={t.settings.icon} back>
      <OptionGroup value={icon} onChange={change} options={APP_ICONS.map((x) => ({ value: x, title: t.settings.icons[x], image: ICON_IMAGES[x] }))} />
      <Txt as="detail" tint={color.secondary} style={st.note}>{t.settings.iconNote}</Txt>
    </Screen>
  );
}

export function TranslationScreen() {
  const t = useT();
  const value = useApp((x) => x.settings.translationId);
  return (
    <Screen title={t.settings.translation} back>
      <Txt tint={color.secondary}>{t.settings.translationNote}</Txt>
      <OptionGroup value={value} onChange={(translationId) => useApp.getState().update({ translationId })} options={content.translations().map((x) => ({ value: x.id, title: x.name, detail: t.settings.languages[x.lang] }))} />
    </Screen>
  );
}

export function SourcesScreen() {
  const t = useT();
  const items = [['Louis Segond 1910', t.sources.lsg], ['World English Bible', t.sources.web], [t.sources.commentary, t.sources.commentaryText], [t.sources.fonts, t.sources.fontsText], [t.sources.icons, t.sources.iconsText]];
  return (
    <Screen title={t.settings.sources} back>
      {items.map(([title, text]) => (
        <Card key={title} gap={space.xs}>
          <Txt as="label">{title}</Txt>
          <Txt as="detail" tint={color.secondary}>{text}</Txt>
        </Card>
      ))}
    </Screen>
  );
}

const st = StyleSheet.create({ stack: { gap: space.lg }, badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }, note: { paddingHorizontal: space.sm }, credit: { marginTop: 'auto', textAlign: 'center' } });
