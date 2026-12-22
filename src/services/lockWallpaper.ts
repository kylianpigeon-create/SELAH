import { Asset } from 'expo-asset';
import { requireOptionalNativeModule } from 'expo';
import * as content from '@/database/content';
import { versesFrom } from '@/domain/dailyVerse';
import { localDate } from '@/domain/schedule';
import { oneVerse } from '@/domain/types';
import { useApp } from '@/stores/app';

export type Look = {
  size: 'small' | 'medium' | 'large';
  align: 'left' | 'center' | 'right';
  tone: 'light' | 'dark';
  /** Haut du verset et limite basse à ne pas dépasser, en dp depuis le haut de l'écran. */
  top: number;
  bottom: number;
  photo: string;
  source: 'photo' | 'selah';
};
export type Entry = { date: string; text: string; reference: string };
export type Fit = { fontSize: number; height: number; top: number; veil: number; /** Coupées par Android : l'aperçu les reprend telles quelles. */ lines: string[] };
export type Status = Look & { entries: Entry[]; replaced: boolean };

/** Absent hors Android : la ligne des réglages reste alors masquée. */
const native = requireOptionalNativeModule<{
  isSupported: () => boolean;
  status: () => string | null;
  fit: (look: string, text: string) => Fit;
  prepare: (address: string, landscape: boolean) => Promise<string>;
  save: (config: string) => Promise<void>;
  updateEntries: (entries: string) => Promise<void>;
  stop: () => Promise<void>;
  pickPhoto: () => Promise<string | null>;
}>('LockWallpaper');

const DAYS = 30;

export const canSetWallpaper = native?.isSupported() ?? false;

export function readWallpaper(): Status | null {
  const status = native?.status();
  return status ? (JSON.parse(status) as Status) : null;
}

/** Versets du jour des trente prochains jours, écrits dans la traduction et la langue actuelles. */
export function upcomingVerses(): Entry[] {
  const { translationId, appLang } = useApp.getState().settings;
  return versesFrom(localDate(new Date()), DAYS, content.picks()).map(({ date, verse }) => {
    const range = oneVerse(verse);
    return { date, text: content.verseText(verse, translationId), reference: content.reference(range, translationId, appLang) };
  });
}

export const fitVerse = (look: Look, text: string): Fit => native!.fit(JSON.stringify(look), text);

/** Photo de la personne, recadrée à l'écran. Rien si elle ferme le sélecteur. */
export async function choosePhoto(): Promise<string | null> {
  const picked = await native!.pickPhoto();
  return picked ? native!.prepare(picked, false) : null;
}

export async function selahPhoto(): Promise<string> {
  const asset = await Asset.fromModule(require('../../assets/brand/visuel.jpg')).downloadAsync();
  return native!.prepare(asset.localUri ?? asset.uri, true);
}

export async function saveWallpaper(look: Look, entries: Entry[]) {
  await native!.save(JSON.stringify({ ...look, entries }));
  useApp.getState().touch();
}

export async function stopWallpaper() {
  await native!.stop();
  useApp.getState().touch();
}

/** Suit la date, la langue et la traduction. Ne touche plus au fond si le téléphone en affiche un autre. */
export async function syncWallpaper() {
  const status = readWallpaper();
  if (!status || status.replaced) return;
  const entries = upcomingVerses();
  if (JSON.stringify(entries) !== JSON.stringify(status.entries)) await native!.updateEntries(JSON.stringify(entries));
}
