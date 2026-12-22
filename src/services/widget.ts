import * as content from '@/database/content';
import { verseOfDay } from '@/domain/dailyVerse';
import { localDate } from '@/domain/schedule';
import { oneVerse, rangeKey } from '@/domain/types';
import { dictionary } from '@/i18n';
import { useApp } from '@/stores/app';
import { passageWidget, type PassageWidgetProps } from '@/widgets/SelahPassage';

let sent = '';

/** Envoie au widget le verset du jour. Le widget ne lit jamais SQLite. */
export function syncWidget() {
  const { appLang, translationId } = useApp.getState().settings;
  const range = oneVerse(verseOfDay(localDate(new Date()), content.picks()));
  const props: PassageWidgetProps = {
    label: dictionary(appLang).widget.title,
    reference: content.reference(range, translationId, appLang),
    title: '',
    text: content.verseText(range.start, translationId).replace(/\n/g, ' '),
    url: `selah://passage/${rangeKey(range)}`,
  };
  const key = JSON.stringify(props);
  if (key === sent) return;
  passageWidget.updateSnapshot(props);
  sent = key;
}
