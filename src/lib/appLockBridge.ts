/** Avoids circular imports between AuthContext and AppLockContext. */
let markFreshSessionFn: (() => void) | null = null;

export function setAppLockFreshSessionHandler(handler: (() => void) | null) {
  markFreshSessionFn = handler;
}

export function notifyFreshSession() {
  markFreshSessionFn?.();
}
