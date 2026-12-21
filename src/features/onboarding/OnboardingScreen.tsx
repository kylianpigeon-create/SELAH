import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { BackHandler, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BibleText } from '@/components/BibleText';
import { OptionGroup } from '@/components/choices';
import { Logo } from '@/components/Logo';
import { useOpenPassage } from '@/components/passage';
import { DEFAULT_INTERVAL, IntervalPicker, pickTime, TimeRows, type Interval } from '@/components/time';
import { Badge, Button, Card, IconButton, ListRow, ProgressBar, Rows, Txt } from '@/components/ui';
import * as content from '@/database/content';
import { hourlySlots, normalizeSlots } from '@/domain/schedule';
import { MODES, SUPPORT_LEVELS, type Mode, type SupportLevel } from '@/domain/types';
import { formatTime, useLang, useT } from '@/i18n';
import { Swap } from '@/motion/Swap';
import { enableReminders } from '@/services/reminders';
import { getToday, switchMode } from '@/services/today';
import { useApp } from '@/stores/app';
import { color, radius, space } from '@/theme';

type Step = 'welcome' | 'mode' | 'path' | 'rhythm' | 'interval' | 'support' | 'time' | 'ready';
type Rhythm = 'once' | 'twice' | 'several';
const STAGE: Record<Step, number> = { welcome: 0, mode: 1, path: 1, rhythm: 2, interval: 2, support: 3, time: 4, ready: 0 };
const PRESETS = ['07:30', '12:30', '21:00'] as const;

export function OnboardingScreen() {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const openPassage = useOpenPassage();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const translationId = useApp((x) => x.settings.translationId);

  const [step, setStep] = useState<Step>('welcome');
  const [forward, setForward] = useState(true);
  const [mode, setMode] = useState<Mode>('stories');
  const [paths, setPaths] = useState<Record<'stories' | 'themes', string>>(() => ({
    stories: content.paths(lang).find((p) => p.kind === 'story')?.id ?? '',
    themes: content.paths(lang).find((p) => p.kind === 'theme')?.id ?? '',
  }));
  const [rhythm, setRhythm] = useState<Rhythm>('once');
  const [interval, setInterval] = useState<Interval>(DEFAULT_INTERVAL);
  const [once, setOnce] = useState('07:30');
  const [twice, setTwice] = useState(['07:30', '21:00']);
  const [support, setSupport] = useState<SupportLevel>('guided');
  const [remind, setRemind] = useState(false);
  const [busy, setBusy] = useState(false);

  const followed = mode === 'stories' || mode === 'themes' ? mode : null;
  const slots = rhythm === 'once' ? [once] : rhythm === 'twice' ? normalizeSlots(twice) : hourlySlots(interval.every, interval.from, interval.to);
  const order: Step[] = ['welcome', 'mode', ...(followed ? (['path'] as const) : []), 'rhythm', ...(rhythm === 'several' ? (['interval'] as const) : []), 'support', 'time', 'ready'];

  const go = (to: Step) => {
    setForward(order.indexOf(to) > order.indexOf(step));
    setStep(to);
  };
  const next = () => go(order[order.indexOf(step) + 1]);
  const back = () => go(order[Math.max(0, order.indexOf(step) - 1)]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step === 'welcome') return false;
      back();
      return true;
    });
    return () => sub.remove();
  });

  const save = () => {
    useApp.getState().update({ supportLevel: support, slotTimes: slots });
    switchMode(mode, followed ? paths[followed] : null);
  };
  /** L'autorisation n'est demandée qu'ici, quand la personne choisit un rappel. */
  const chooseReminder = async (on: boolean) => {
    if (busy) return;
    setBusy(true);
    setRemind(on);
    save();
    if (on) await enableReminders().catch((e) => console.warn(e));
    else useApp.getState().update({ remindersEnabled: false });
    setBusy(false);
    next();
  };
  const finish = (open: boolean) => {
    save();
    useApp.getState().update({ onboardedAt: new Date().toISOString() });
    router.replace('/');
    const today = getToday();
    if (open && today.state === 'reading') openPassage(today.passage);
  };

  const stage = STAGE[step];
  const d = forward ? 1 : -1;
  const pathOptions = content.paths(lang).filter((p) => p.kind === (mode === 'themes' ? 'theme' : 'story'));
  const chosenPath = followed ? content.path(paths[followed], lang) : null;

  const views: Record<Step, () => { title: string; note?: string; body: ReactNode; footer: ReactNode; hero?: ReactNode }> = {
    welcome: () => ({
      title: t.onboarding.title,
      hero: (
        <View style={[s.hero, { height: Math.min(428, height * 0.46) }]}>
          <Image source={require('../../../assets/brand/visuel.jpg')} contentFit="cover" style={StyleSheet.absoluteFill} accessible={false} />
          <Logo />
        </View>
      ),
      body: <Txt tint={color.secondary}>{t.onboarding.intro}</Txt>,
      footer: (
        <>
          <Button label={t.onboarding.start} onPress={next} />
          <Button kind="ghost" label={t.onboarding.skip} onPress={() => finish(false)} />
          <Txt as="detail" tint={color.secondary} style={s.center}>{t.onboarding.promise}</Txt>
        </>
      ),
    }),
    mode: () => ({
      title: t.onboarding.mode, note: t.onboarding.modeNote,
      body: <OptionGroup value={mode} onChange={setMode} options={MODES.map((m) => ({ value: m, ...t.modes[m] }))} />,
      footer: <Button label={t.common.continue} onPress={next} />,
    }),
    path: () => ({
      title: mode === 'themes' ? t.onboarding.theme : t.onboarding.story, note: t.onboarding.pathNote,
      body: followed ? <OptionGroup value={paths[followed]} onChange={(id) => setPaths((p) => ({ ...p, [followed]: id }))} options={pathOptions.map((p) => ({ value: p.id, title: p.title, detail: `${p.description} ${t.common.passages(p.count)}${p.source ? `, ${p.source}` : ''}.` }))} /> : null,
      footer: <Button label={t.common.continue} onPress={next} />,
    }),
    rhythm: () => ({
      title: t.onboarding.rhythm, note: t.onboarding.rhythmNote,
      body: <OptionGroup value={rhythm} onChange={setRhythm} options={[{ value: 'once', title: t.rhythm.once, detail: t.rhythm.onceDetail }, { value: 'twice', title: t.rhythm.twice, detail: t.rhythm.twiceDetail }, { value: 'several', title: t.rhythm.several, detail: t.rhythm.severalDetail }]} />,
      footer: <Button label={t.common.continue} onPress={next} />,
    }),
    interval: () => ({ title: t.onboarding.interval, body: <IntervalPicker value={interval} onChange={setInterval} />, footer: <Button label={t.common.continue} onPress={next} /> }),
    support: () => ({
      title: t.onboarding.support,
      body: (
        <>
          <OptionGroup value={support} onChange={setSupport} options={SUPPORT_LEVELS.map((l) => ({ value: l, ...t.support[l] }))} />
          <Preview level={support} translationId={translationId} />
        </>
      ),
      footer: <Button label={t.common.continue} onPress={next} />,
    }),
    time: () => {
      const preset = (PRESETS as readonly string[]).includes(once);
      const labels = [t.onboarding.morning, t.onboarding.noon, t.onboarding.evening];
      return {
        title: t.onboarding.time, note: t.onboarding.timeNote,
        body:
          rhythm === 'once' ? (
            <OptionGroup
              value={preset ? once : 'other'}
              onChange={(v) => (v === 'other' ? pickTime(once, lang, setOnce) : setOnce(v))}
              options={[...PRESETS.map((p, i) => ({ value: p as string, title: labels[i], detail: formatTime(p, lang) })), { value: 'other', title: t.onboarding.other, detail: preset ? t.onboarding.otherDetail : formatTime(once, lang) }]}
            />
          ) : rhythm === 'twice' ? (
            <TimeRows slots={twice} onChange={setTwice} />
          ) : (
            <Card gap={space.md}>
              <Txt as="label">{t.rhythm.perDay(slots.length)}</Txt>
              <View style={s.badges}>{slots.map((x) => <Badge key={x} label={formatTime(x, lang)} />)}</View>
            </Card>
          ),
        footer: (
          <>
            <Button label={t.onboarding.remind} onPress={() => chooseReminder(true)} />
            <Button kind="ghost" label={t.onboarding.noRemind} onPress={() => chooseReminder(false)} />
          </>
        ),
      };
    },
    ready: () => ({
      title: t.onboarding.ready, note: t.onboarding.readyNote,
      hero: <Image source={require('../../../assets/brand/visuel.jpg')} contentFit="cover" style={[s.hero, { height: Math.min(331, height * 0.32) }]} accessible={false} />,
      body: (
        <Rows>
          {[
            followed ? <ListRow key="p" title={mode === 'themes' ? t.onboarding.rows.theme : t.onboarding.rows.story} value={chosenPath?.title} onPress={() => go('path')} /> : <ListRow key="m" title={t.onboarding.rows.mode} value={t.modes[mode].title} onPress={() => go('mode')} />,
            <ListRow key="r" title={t.onboarding.rows.rhythm} value={t.rhythm.count(slots.length)} onPress={() => go('rhythm')} />,
            <ListRow key="s" title={t.onboarding.rows.support} value={t.support[support].title} onPress={() => go('support')} />,
            <ListRow key="t" title={t.onboarding.rows.reminder} value={remind ? slots.length > 2 ? t.rhythm.count(slots.length) : slots.map((x) => formatTime(x, lang)).join(', ') : t.onboarding.noReminder} onPress={() => go('time')} />,
          ]}
        </Rows>
      ),
      footer: <Button label={t.onboarding.read} onPress={() => finish(true)} />,
    }),
  };

  const view = views[step]();
  return (
    <View style={[s.root, { paddingTop: insets.top + space.sm }]}>
      {stage > 0 ? (
        <View style={s.header}>
          <IconButton icon="back" label={t.common.back} onPress={back} />
          <View style={s.stage}>
            <Swap id={stage}><Txt as="detail" tint={color.secondary}>{t.onboarding.step(stage)}</Txt></Swap>
            <ProgressBar value={stage / 4} label={t.onboarding.step(stage)} />
          </View>
        </View>
      ) : null}
      {/* Même geste que le carrousel du KP Kit : l'étape suivante arrive du côté où l'on va. */}
      <Swap id={step} style={s.flex} layerStyle={s.flex} motion="easeSmooth" enter={{ x: d * 52, scale: 1.04, blur: 4 }} exit={{ x: d * -52, scale: 0.97, blur: 4 }}>
        <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
          {view.hero}
          <View style={s.titles}>
            <Txt as="display" accessibilityRole="header">{view.title}</Txt>
            {view.note ? <Txt tint={color.secondary}>{view.note}</Txt> : null}
          </View>
          {view.body}
        </ScrollView>
        <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, space.lg) }]}>{view.footer}</View>
      </Swap>
    </View>
  );
}

function Preview({ level, translationId }: { level: SupportLevel; translationId: string }) {
  const t = useT();
  const lang = useLang();
  const range = { start: 19023002, end: 19023002 };
  const rows = content.verses(range, translationId).map((r) => ({ ...r, verse: 0 }));
  const name = content.translations().find((x) => x.id === translationId)?.name ?? '';
  const reference = content.reference(range, translationId, lang);
  return (
    <Card>
      <Swap id={level} layerStyle={s.preview}>
        <Txt as="micro" tint={color.secondary}>{t.onboarding.preview(t.support[level].title)}</Txt>
        <BibleText excerpt rows={rows} label={t.reading.bibleText(reference)} />
        <Txt as="detail" tint={color.secondary}>{`${reference}, ${name}`}</Txt>
        {level !== 'essential' ? <Txt as="detail">{t.onboarding.previewText}</Txt> : null}
        {level === 'deep' ? <Txt as="detail">{t.onboarding.previewDeep}</Txt> : null}
      </Swap>
    </Card>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.canvas, maxWidth: 640, width: '100%', alignSelf: 'center' },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, minHeight: 48, marginBottom: space.sm },
  stage: { flex: 1, gap: space.sm },
  content: { paddingHorizontal: space.lg, paddingBottom: space.lg, gap: space.lg },
  titles: { gap: space.xs },
  hero: { borderRadius: radius.xl, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', width: '100%' },
  footer: { paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.xs },
  center: { textAlign: 'center', paddingVertical: space.xs },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  preview: { gap: space.sm },
});
