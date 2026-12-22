import type { Lang } from '@/domain/types';
import { useApp } from '@/stores/app';
import { en } from './en';
import { fr, type Dictionary } from './fr';

export type { Dictionary };
export const dictionary = (lang: Lang): Dictionary => (lang === 'fr' ? fr : en);
export const useLang = (): Lang => useApp((s) => s.settings.appLang);
export const useT = (): Dictionary => dictionary(useLang());

/** '07:30' → « 7 h 30 » ou « 7:30 AM ». */
export function formatTime(time: string, lang: Lang): string {
  const h = Number(time.slice(0, 2));
  const m = time.slice(3, 5);
  if (lang === 'fr') return m === '00' ? `${h} h` : `${h} h ${m}`;
  return `${h % 12 || 12}${m === '00' ? '' : `:${m}`} ${h < 12 ? 'AM' : 'PM'}`;
}

/** Espaces insécables du français : devant ? ! : ; », après «, et dans « 7 h 30 ». */
export const typeset = (text: string) =>
  text.replace(/ ([?!:;»])/g, '\u00A0$1').replace(/« /g, '«\u00A0').replace(/(\d) (h|min|passages?|AM|PM)\b/g, '$1\u00A0$2').replace(/ (sur|of) (\d)/g, ' $1\u00A0$2').replace(/\bh (\d)/g, 'h\u00A0$1');
