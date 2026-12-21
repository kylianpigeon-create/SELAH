import type { Look } from '@/services/lockWallpaper';
import { SCREEN, SHORTCUTS_TOP } from './LockScreen';

/** Réglage de départ : vers le milieu, pour laisser la place aux premières notifications sous l'horloge. */
export const firstLook = (photo: string, source: Look['source']): Look => ({ photo, source, size: 'medium', align: 'left', tone: 'light', top: Math.round(SCREEN.height * 0.48), bottom: SHORTCUTS_TOP - 16 });
