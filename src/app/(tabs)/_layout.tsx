import { Tabs } from 'expo-router/js-tabs';
import { Easing } from 'react-native';
import { TabBar } from '@/components/TabBar';
import { color } from '@/theme';

export default function Layout() {
  return (
    <Tabs
      tabBar={({ state, emitter, navigateToTab }) => (
        <TabBar
          index={state.index}
          routes={state.routes}
          onSelect={(i) => {
            const route = state.routes[i];
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (i !== state.index && !event.defaultPrevented) navigateToTab(route.key);
          }}
        />
      )}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: color.canvas },
        // Bascule d'onglet du KP Kit : 12 px dans le sens du déplacement, 200 ms.
        transitionSpec: { animation: 'timing', config: { duration: 200, easing: Easing.bezier(0.2, 0, 0, 1) } },
        sceneStyleInterpolator: ({ current }) => ({
          sceneStyle: {
            opacity: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0] }),
            transform: [{ translateX: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [-12, 0, 12] }) }],
          },
        }),
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="discover" />
      <Tabs.Screen name="favorites" />
      <Tabs.Screen name="journey" />
    </Tabs>
  );
}
