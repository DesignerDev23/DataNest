import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import type { RefObject } from 'react';
import type { View } from 'react-native';
import type { PurchaseReceipt } from '../types/purchaseReceipt';
import { RECEIPT_CAPTURE_WIDTH } from '../components/ReceiptCard';

/** Output width in pixels — keeps shared PNG compact like mobile banking receipts. */
const SHARE_IMAGE_WIDTH = 320;

export async function shareReceiptAsPng(
  receiptRef: RefObject<View | null>,
  _receipt: PurchaseReceipt
): Promise<boolean> {
  if (!receiptRef.current) return false;

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) return false;

  const uri = await captureRef(receiptRef, {
    format: 'png',
    quality: 0.92,
    result: 'tmpfile',
    width: SHARE_IMAGE_WIDTH,
    snapshotContentContainer: false,
  });

  await Sharing.shareAsync(uri, {
    mimeType: 'image/png',
    dialogTitle: 'Share receipt',
    UTI: 'public.png',
  });

  return true;
}

export { RECEIPT_CAPTURE_WIDTH };
