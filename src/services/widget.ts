import { Platform } from 'react-native';
import * as content from '@/database/content';
import { versesFrom } from '@/domain/dailyVerse';
import { localDate } from '@/domain/schedule';
import { oneVerse, rangeKey } from '@/domain/types';
import { dictionary } from '@/i18n';
import { useApp } from '@/stores/app';
import { passageWidget, type PassageWidgetProps } from '@/widgets/SelahPassage';

/** iOS change de verset chaque nuit d'après ces jours envoyés d'avance. Android ne sait afficher que le verset envoyé en dernier. */
const DAYS = Platform.OS === 'ios' ? 30 : 1;

let sent = '';

/** Envoie au widget le verset du jour. Le widget ne lit jamais SQLite. */
export function syncWidget() {
  const { appLang, translationId } = useApp.getState().settings;
  const entries = versesFrom(localDate(new Date()), DAYS, content.picks()).map(({ date, verse }) => {
    const range = oneVerse(verse);
    const props: PassageWidgetProps = {
      label: dictionary(appLang).widget.title,
      reference: content.reference(range, translationId, appLang),
      title: '',
      text: content.verseText(range.start, translationId).replace(/\n/g, ' '),
      url: `selah://passage/${rangeKey(range)}`,
    };
    return { date: new Date(`${date}T00:00:00`), props };
  });
  const key = JSON.stringify(entries);
  if (key === sent) return;
  if (Platform.OS === 'ios') passageWidget.updateTimeline(entries);
  else passageWidget.updateSnapshot(entries[0].props);
  sent = key;
}
