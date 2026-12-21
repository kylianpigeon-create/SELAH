import { daysBetween, localDate } from '@/domain/schedule';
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

const parse = (date: string) => new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)), 12);

export function longDate(date: string, lang: Lang): string {
  const sameYear = date.slice(0, 4) === localDate(new Date()).slice(0, 4);
  const text = parse(date).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', ...(sameYear ? null : { year: 'numeric' }) });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** « aujourd'hui », « hier », « samedi », puis « le 12 décembre ». S'écrit en milieu de phrase. */
export function relativeDate(date: string, lang: Lang, now = new Date()): string {
  const ago = daysBetween(date, localDate(now));
  if (ago <= 0) return lang === 'fr' ? "aujourd'hui" : 'today';
  if (ago === 1) return lang === 'fr' ? 'hier' : 'yesterday';
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB';
  if (ago < 7) return `${lang === 'fr' ? '' : 'on '}${parse(date).toLocaleDateString(locale, { weekday: 'long' })}`;
  const sameYear = date.slice(0, 4) === localDate(now).slice(0, 4);
  return `${lang === 'fr' ? 'le' : 'on'} ${parse(date).toLocaleDateString(locale, { day: 'numeric', month: 'long', ...(sameYear ? null : { year: 'numeric' }) })}`;
}

/** Espaces insécables du français : devant ? ! : ; », après «, et dans « 7 h 30 ». */
export const typeset = (text: string) =>
  text.replace(/ ([?!:;»])/g, '\u00A0$1').replace(/« /g, '«\u00A0').replace(/(\d) (h|min|passages?|AM|PM)\b/g, '$1\u00A0$2').replace(/ (sur|of) (\d)/g, ' $1\u00A0$2').replace(/\bh (\d)/g, 'h\u00A0$1');
