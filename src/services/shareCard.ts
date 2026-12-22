import * as Sharing from 'expo-sharing';
import type { ComponentRef, RefObject } from 'react';
import { PixelRatio, Platform, type View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

/** Largeur attendue par Instagram, WhatsApp et les autres. */
const IMAGE_WIDTH = 1080;
export const CAPTURE_WIDTH = IMAGE_WIDTH / PixelRatio.get();

export async function shareCard(card: RefObject<ComponentRef<typeof View> | null>, ratio: number, title: string) {
  // L'outil de capture attend des pixels sur Android et des points sur iOS.
  const width = Platform.OS === 'ios' ? CAPTURE_WIDTH : IMAGE_WIDTH;
  const uri = await captureRef(card, { format: 'jpg', quality: 0.95, result: 'tmpfile', width, height: Math.round(width * ratio) });
  await Sharing.shareAsync(uri, { mimeType: 'image/jpeg', dialogTitle: title });
}
