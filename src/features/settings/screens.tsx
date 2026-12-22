import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Platform, StyleSheet } from 'react-native';
import { OptionGroup } from '@/components/choices';
import { EmptyCard } from '@/components/EmptyCard';
import { Screen } from '@/components/Screen';
import { useToast } from '@/components/Toast';
import { Button, Card, ListRow, Rows, SectionTitle, Txt } from '@/components/ui';
import * as content from '@/database/content';
import { toTime } from '@/domain/schedule';
import type { Lang } from '@/domain/types';
import { formatTime, useLang, useT } from '@/i18n';
import { APP_ICONS, canChangeIcon, changeIcon, readIcon, type AppIcon } from '@/services/appIcon';
import { canSetWallpaper, readWallpaper } from '@/services/lockWallpaper';
import { disableReminders, enableReminders, isAllowed, syncReminders } from '@/services/reminders';
import { useApp } from '@/stores/app';
import { color, space } from '@/theme';

/** Adresse du dépôt public. Vide tant qu'il n'est pas ouvert : la ligne « Code source » reste masquée. */
const SOURCE_URL = '';

export function SettingsScreen() {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const s = useApp((x) => x.settings);
  const [icon, setIcon] = useState(readIcon);
  const [wallpaper, setWallpaper] = useState(readWallpaper);
  useFocusEffect(useCallback(() => {
    setIcon(readIcon());
    setWallpaper(readWallpaper());
  }, []));
  return (
    <Screen title={t.settings.title} back>
      <Rows>
        {[
          <ListRow key="n" title={t.settings.reminder} value={s.remindersEnabled ? formatTime(s.reminderTime, lang) : t.settings.off} onPress={() => router.push('/settings/reminder')} />,
          <ListRow key="t" title={t.settings.translation} value={content.translations().find((x) => x.id === s.translationId)?.name} onPress={() => router.push('/settings/translation')} />,
          <ListRow key="l" title={t.settings.language} value={t.settings.languages[s.appLang]} onPress={() => router.push('/settings/language')} />,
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

const asDate = (time: string) => new Date(new Date().setHours(Number(time.slice(0, 2)), Number(time.slice(3, 5)), 0, 0));

/** Sélecteur d'heure du téléphone : une fenêtre sur Android, une roulette sous la ligne « Heure » sur iOS. */
const pickTime = (current: string, lang: Lang, onPick: (time: string) => void) =>
  DateTimePickerAndroid.open({ value: asDate(current), mode: 'time', is24Hour: lang === 'fr', onValueChange: (_, date) => onPick(toTime(date.getHours() * 60 + date.getMinutes())) });

function TimeWheel({ time, lang, onPick }: { time: string; lang: Lang; onPick: (time: string) => void }) {
  return <DateTimePicker value={asDate(time)} mode="time" display="spinner" locale={lang === 'fr' ? 'fr-FR' : 'en-US'} themeVariant="light" style={st.wheel} textColor={color.text} onValueChange={(_, date) => onPick(toTime(date.getHours() * 60 + date.getMinutes()))} />;
}

export function ReminderScreen() {
  const t = useT();
  const lang = useLang();
  const { remindersEnabled, reminderTime } = useApp((x) => x.settings);
  const time = formatTime(reminderTime, lang);
  const show = useToast((x) => x.show);
  const [allowed, setAllowed] = useState(true);
  const [wheel, setWheel] = useState(false);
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
    if (ok) show({ text: t.settings.reminderOn(time), mark: 'bell' });
  };
  const turnOff = async () => {
    await disableReminders();
    show({ text: t.settings.reminderOff, mark: 'check' });
  };
  const change = (next: string) => {
    useApp.getState().update({ reminderTime: next });
    syncReminders().catch((e) => console.warn(e));
  };
  const denied = remindersEnabled && !allowed;
  return (
    <Screen title={t.settings.reminder} back>
      {denied ? <EmptyCard title={t.settings.deniedTitle} text={t.settings.deniedText(time)} action={t.settings.openSystem} onPress={() => Linking.openSettings()} /> : null}
      <Rows>{[<ListRow key="h" title={t.settings.time} value={time} onPress={() => (Platform.OS === 'ios' ? setWheel(!wheel) : pickTime(reminderTime, lang, change))} />, wheel ? <TimeWheel key="w" time={reminderTime} lang={lang} onPick={change} /> : null]}</Rows>
      {!denied ? <Txt as="detail" tint={color.secondary} style={st.note}>{t.settings.reminderNote}</Txt> : null}
      {remindersEnabled ? <Button kind={denied ? 'ghost' : 'outline'} label={t.settings.stopReminding} onPress={turnOff} /> : <Button label={t.settings.remindMe} onPress={turnOn} />}
    </Screen>
  );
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
      {Platform.OS === 'android' ? <Txt as="detail" tint={color.secondary} style={st.note}>{t.settings.iconNote}</Txt> : null}
    </Screen>
  );
}

export function TranslationScreen() {
  const t = useT();
  const value = useApp((x) => x.settings.translationId);
  return (
    <Screen title={t.settings.translation} back>
      <Txt tint={color.secondary}>{t.settings.translationNote}</Txt>
      <OptionGroup value={value} onChange={(translationId) => useApp.getState().update({ translationId })} options={content.translations().map((x) => ({ value: x.id, title: x.name, detail: t.settings.translationDetails[x.id] ?? t.settings.languages[x.lang] }))} />
    </Screen>
  );
}

export function SourcesScreen() {
  const t = useT();
  const items = [['Louis Segond 1910', t.sources.lsg], ['Néo-Crampon Libre', t.sources.ncl], ['World English Bible', t.sources.web], [t.sources.fonts, t.sources.fontsText], [t.sources.icons, t.sources.iconsText]];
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

const st = StyleSheet.create({ wheel: { alignSelf: 'center' }, note: { paddingHorizontal: space.sm }, credit: { marginTop: 'auto', textAlign: 'center' } });
