import { requireOptionalNativeModule } from 'expo';

export const APP_ICONS = ['color', 'white'] as const;
export type AppIcon = (typeof APP_ICONS)[number];

/** Absent hors Android : la ligne des réglages reste alors masquée. */
const native = requireOptionalNativeModule<{ get: () => AppIcon; set: (icon: AppIcon) => void }>('AppIcon');

export const canChangeIcon = native !== null;
export const readIcon = (): AppIcon => native?.get() ?? 'color';
export const changeIcon = (icon: AppIcon) => native?.set(icon);
