import { Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, frame, lineLimit, minimumScaleFactor, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { PassageWidgetProps } from './SelahPassage';

/** Exécuté hors de l'app par le système : aucune variable du module ni hook ici, seulement les props. */
const PassageWidget = (props: PassageWidgetProps, environment: WidgetEnvironment) => {
  'widget';
  const dark = environment.colorScheme === 'dark';
  const small = environment.widgetFamily === 'systemSmall';
  return (
    <VStack
      alignment="leading"
      spacing={small ? 4 : 8}
      modifiers={[frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'topLeading' }), containerBackground(dark ? '#111827' : '#FFFFFF', 'widget'), widgetURL(props.url)]}
    >
      <Text modifiers={[font({ size: small ? 12 : 13, weight: 'medium' }), foregroundStyle(dark ? '#9CA3AF' : '#6B7280'), lineLimit(1), minimumScaleFactor(0.8)]}>
        {small || !props.reference ? props.reference || props.label : `${props.label} · ${props.reference}`}
      </Text>
      <Text modifiers={[font({ size: small ? 15 : environment.widgetFamily === 'systemLarge' ? 22 : 16 }), foregroundStyle(dark ? '#F3F4F6' : '#111827'), minimumScaleFactor(0.65)]}>{props.text}</Text>
      <Spacer minLength={0} />
    </VStack>
  );
};

export const passageWidget = createWidget('SelahPassage', PassageWidget);
