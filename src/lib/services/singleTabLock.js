const CHANNEL_NAME = 'immediatesalary-tab-lock';
const LOCK_KEY = 'immediatesalary_tab_lock';
const HEARTBEAT_MS = 2000;

function readLock() {
  try {
    const raw = localStorage.getItem(LOCK_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeLock(scope, tabId) {
  localStorage.setItem(
    LOCK_KEY,
    JSON.stringify({ scope, tabId, at: Date.now() })
  );
}

export function getOrCreateTabId() {
  const existing = sessionStorage.getItem('immediatesalary_tab_id');
  if (existing) return existing;
  const tabId =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `tab-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  sessionStorage.setItem('immediatesalary_tab_id', tabId);
  return tabId;
}

/**
 * Claim this tab as the only active UI for the scope (customer | admin).
 * Broadcasts to other tabs so they can log out.
 */
export function claimTabLock(scope, tabId = getOrCreateTabId()) {
  writeLock(scope, tabId);
  try {
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.postMessage({ type: 'TAB_CLAIM', scope, tabId });
    channel.close();
  } catch {
    /* BroadcastChannel unsupported */
  }
  return tabId;
}

/**
 * Monitor for another tab taking over the same scope.
 * @returns cleanup function
 */
export function startTabLockMonitor({ scope, tabId, onSuperseded }) {
  if (typeof window === 'undefined') return () => {};

  let channel;
  try {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event) => {
      const data = event.data || {};
      if (data.type === 'TAB_CLAIM' && data.scope === scope && data.tabId !== tabId) {
        onSuperseded();
      }
    };
  } catch {
    channel = null;
  }

  const onStorage = (event) => {
    if (event.key !== LOCK_KEY) return;
    const lock = readLock();
    if (lock?.scope === scope && lock.tabId !== tabId) {
      onSuperseded();
    }
  };
  window.addEventListener('storage', onStorage);

  const interval = setInterval(() => {
    const lock = readLock();
    if (lock?.scope === scope && lock.tabId !== tabId) {
      onSuperseded();
      return;
    }
    writeLock(scope, tabId);
  }, HEARTBEAT_MS);

  return () => {
    clearInterval(interval);
    window.removeEventListener('storage', onStorage);
    if (channel) channel.close();
  };
}

export function releaseTabLock(scope, tabId) {
  const lock = readLock();
  if (lock?.scope === scope && lock.tabId === tabId) {
    localStorage.removeItem(LOCK_KEY);
  }
}
