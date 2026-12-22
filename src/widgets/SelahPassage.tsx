import { Box, Column, Spacer, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, height, openURL, padding } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

export type PassageWidgetProps = { label: string; reference: string; title: string; text: string; url: string };

/**
 * Exécuté hors de l'app par le système : aucune variable du module ni hook ici, seulement les props.
 * « Ton verset » et non « Verset du jour » : Android ne rafraîchit le widget qu'à l'ouverture de l'app.
 */
const PassageWidget = (props: PassageWidgetProps, environment: WidgetEnvironment) => {
  'widget';
  const dark = environment.colorScheme === 'dark';
  const ink = dark ? '#F3F4F6' : '#111827';
  const quiet = dark ? '#9CA3AF' : '#6B7280';
  return (
    <Box modifiers={[fillMaxSize(), background(dark ? '#111827' : '#FFFFFF'), cornerRadius(20), openURL(props.url)]}>
      <Column modifiers={[fillMaxSize(), padding(16, 14, 16, 14)]}>
        <Text color={quiet} maxLines={1} style={{ fontSize: 13, fontWeight: '500' }}>{props.reference ? `${props.label} · ${props.reference}` : props.label}</Text>
        <Spacer modifiers={[height(8)]} />
        <Text color={ink} maxLines={6} style={{ fontSize: 16 }}>{props.text}</Text>
      </Column>
    </Box>
  );
};

export const passageWidget = createWidget('SelahPassage', PassageWidget);
