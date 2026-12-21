import * as Sharing from 'expo-sharing';
import type { ComponentRef, RefObject } from 'react';
import { PixelRatio, type View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

/** Largeur attendue par Instagram, WhatsApp et les autres. */
const IMAGE_WIDTH = 1080;
export const CAPTURE_WIDTH = IMAGE_WIDTH / PixelRatio.get();

export async function shareCard(card: RefObject<ComponentRef<typeof View> | null>, ratio: number, title: string) {
  const uri = await captureRef(card, { format: 'jpg', quality: 0.95, result: 'tmpfile', width: IMAGE_WIDTH, height: Math.round(IMAGE_WIDTH * ratio) });
  await Sharing.shareAsync(uri, { mimeType: 'image/jpeg', dialogTitle: title });
}
