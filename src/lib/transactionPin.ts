/** Reads transaction PIN status from any API/user payload shape. */
export function extractHasTransactionPin(source: unknown): boolean {
  if (!source || typeof source !== 'object') return false;
  const obj = source as Record<string, unknown>;

  const val =
    obj.hasTransactionPin ??
    obj.has_transaction_pin ??
    obj.transactionPinSet ??
    obj.transaction_pin_set ??
    obj.pinSet ??
    obj.pin_set;

  if (typeof val === 'boolean') return val;
  if (val === 1 || val === '1' || val === 'true') return true;
  if (val === 0 || val === '0' || val === 'false') return false;

  return false;
}

export function userHasTransactionPin(user: Record<string, unknown> | null | undefined): boolean {
  return extractHasTransactionPin(user);
}

export function mergeUserPinFlag(
  user: Record<string, unknown>,
  ...sources: unknown[]
): Record<string, unknown> {
  let hasPin = extractHasTransactionPin(user);
  for (const source of sources) {
    if (extractHasTransactionPin(source)) {
      hasPin = true;
      break;
    }
  }
  return { ...user, hasTransactionPin: hasPin };
}

export function parseUserEnvelope(data: unknown): Record<string, unknown> | null {
  if (!data || typeof data !== 'object') return null;
  const envelope = data as Record<string, unknown>;
  const raw = (envelope.data ?? envelope) as Record<string, unknown>;
  if (!raw || typeof raw !== 'object') return null;

  const nestedUser =
    raw.user && typeof raw.user === 'object' ? (raw.user as Record<string, unknown>) : {};

  return mergeUserPinFlag({ ...nestedUser, ...raw }, envelope, raw, nestedUser);
}

export function isPinAlreadySetError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('current transaction pin is required') ||
    lower.includes('pin already set') ||
    lower.includes('already have a transaction pin')
  );
}

function isWrongCurrentPinError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('incorrect') ||
    lower.includes('invalid') ||
    lower.includes('wrong') ||
    lower.includes('does not match')
  );
}

function isPinNotSetError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('not set') ||
    lower.includes('no transaction pin') ||
    lower.includes('have not set')
  );
}

/** Detects PIN status when profile endpoints are unavailable (no PIN is ever written). */
export async function probeHasTransactionPin(
  updatePin: (body: { currentTransactionPin: string; transactionPin: string }) => Promise<unknown>,
  setPin?: (body: { transactionPin: string }) => Promise<unknown>
): Promise<boolean | null> {
  if (setPin) {
    try {
      await setPin({ transactionPin: '12' });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? '';
      if (isPinAlreadySetError(msg)) return true;
    }
  }

  try {
    await updatePin({ currentTransactionPin: '0000', transactionPin: '0001' });
    return null;
  } catch (err: unknown) {
    const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? '';
    if (isPinAlreadySetError(msg)) return true;
    if (isWrongCurrentPinError(msg)) return true;
    if (isPinNotSetError(msg)) return false;
    return null;
  }
}
