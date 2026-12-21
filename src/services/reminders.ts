import * as Notifications from 'expo-notifications';
import { dictionary } from '@/i18n';
import { useApp } from '@/stores/app';

const CHANNEL = 'reading';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export const isAllowed = async () => (await Notifications.getPermissionsAsync()).granted;

/** Un rappel quotidien par créneau, au texte générique : rien à reprogrammer chaque jour. */
export async function syncReminders() {
  const { remindersEnabled, slotTimes, appLang } = useApp.getState().settings;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!remindersEnabled || !(await isAllowed())) return;
  const t = dictionary(appLang).notification;
  await createChannel();
  for (const time of slotTimes) {
    await Notifications.scheduleNotificationAsync({
      content: { title: t.title, body: t.body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: Number(time.slice(0, 2)), minute: Number(time.slice(3, 5)), channelId: CHANNEL },
    });
  }
}

const createChannel = () =>
  Notifications.setNotificationChannelAsync(CHANNEL, { name: dictionary(useApp.getState().settings.appLang).notification.channel, importance: Notifications.AndroidImportance.DEFAULT });

/** Demande l'autorisation, puis programme. Renvoie faux si la personne refuse. */
export async function enableReminders(): Promise<boolean> {
  await createChannel(); // Android 13 et plus : sans canal, la demande ne s'affiche pas.
  const { granted } = await Notifications.requestPermissionsAsync();
  useApp.getState().update({ remindersEnabled: true });
  await syncReminders();
  return granted;
}

export async function disableReminders() {
  useApp.getState().update({ remindersEnabled: false });
  await syncReminders();
}

export const onReminderOpened = (run: () => void) => Notifications.addNotificationResponseReceivedListener(run);
