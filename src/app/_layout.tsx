import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { EmptyCard } from '@/components/EmptyCard';
import { Screen } from '@/components/Screen';
import { ToastHost } from '@/components/Toast';
import { useT } from '@/i18n';
import { onReminderOpened, syncReminders } from '@/services/reminders';
import { syncWallpaper } from '@/services/lockWallpaper';
import { syncWidget } from '@/services/widget';
import { useApp } from '@/stores/app';
import { useVerse } from '@/stores/verse';
import { color } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const { status, load } = useApp();
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (status !== 'loading') SplashScreen.hideAsync().catch(() => {});
  }, [status]);
  if (status === 'loading') return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {status === 'error' ? <Unreadable /> : <Navigation />}
    </SafeAreaProvider>
  );
}

function Unreadable() {
  const t = useT();
  return (
    <Screen title={t.tabs.index}>
      <EmptyCard title={t.error.title} text={t.error.text} action={t.common.retry} onPress={() => useApp.getState().load()} />
    </Screen>
  );
}

function Navigation() {
  const router = useRouter();
  const segments = useSegments();
  const revision = useApp((s) => s.revision);
  useEffect(() => {
    try {
      syncWidget();
    } catch (error) {
      console.warn(error); // Un widget en panne ne doit jamais empêcher de lire.
    }
    syncWallpaper().catch((error) => console.warn(error));
  }, [revision]);
  useEffect(() => {
    const opened = onReminderOpened(() => {
      useVerse.getState().today();
      router.navigate('/');
    });
    syncReminders().catch((error) => console.warn(error));
    // Un nouveau jour a pu commencer pendant l'absence.
    const active = AppState.addEventListener('change', (state) => state === 'active' && useApp.getState().touch());
    return () => {
      opened.remove();
      active.remove();
    };
  }, [router]);
  return (
    <View style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.canvas } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="passage/[range]" />
        <Stack.Screen name="share/[range]" />
        <Stack.Screen name="settings" />
      </Stack>
      <ToastHost above={segments[0] === '(tabs)' ? 'tabs' : (segments as string[]).includes('wallpaper') ? 'footer' : undefined} />
    </View>
  );
}
