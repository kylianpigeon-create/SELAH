import * as content from '@/database/content';
import { rangeKey } from '@/domain/types';
import { dictionary } from '@/i18n';
import { useApp } from '@/stores/app';
import { passageWidget, type PassageWidgetProps } from '@/widgets/SelahPassage';
import { getToday } from './today';

let sent = '';

/** Envoie au widget le passage du créneau en cours. Le widget ne lit jamais SQLite. */
export function syncWidget() {
  const { onboardedAt, appLang, translationId } = useApp.getState().settings;
  const t = dictionary(appLang).widget;
  const today = onboardedAt ? getToday() : null;
  const props: PassageWidgetProps =
    today?.state === 'reading'
      ? {
          label: t.title,
          reference: content.reference(today.passage, translationId, appLang),
          title: content.passageTitle(today.passage.id, appLang) ?? '',
          text: content.verses(today.passage, translationId).filter((v) => v.verse > 0).slice(0, 5).map((v) => v.text).join(' ').slice(0, 420),
          url: `selah://passage/${rangeKey(today.passage)}`,
        }
      : { label: 'SELAH', reference: '', title: '', text: t.empty, url: 'selah://' };
  const key = JSON.stringify(props);
  if (key === sent) return;
  passageWidget.updateSnapshot(props);
  sent = key;
}
