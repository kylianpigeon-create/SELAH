import { requireOptionalNativeModule } from 'expo';

export const APP_ICONS = ['color', 'white'] as const;
export type AppIcon = (typeof APP_ICONS)[number];

/** iOS change l'icône tout de suite ; Android attend que l'app soit quittée. */
const native = requireOptionalNativeModule<{ get: () => AppIcon; set: (icon: AppIcon) => void }>('AppIcon');

export const canChangeIcon = native !== null;
export const readIcon = (): AppIcon => native?.get() ?? 'color';
export const changeIcon = (icon: AppIcon) => native?.set(icon);
