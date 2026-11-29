import { lazy } from 'react';

const RELOAD_KEY = 'immediatesalary:chunk-reload';

export function isChunkLoadError(error) {
  const msg = String(error?.message || error || '');
  return (
    error?.name === 'ChunkLoadError' ||
    /Failed to fetch dynamically imported module/i.test(msg) ||
    /Importing a module script failed/i.test(msg) ||
    /Loading chunk [\d]+ failed/i.test(msg) ||
    /Loading CSS chunk [\d]+ failed/i.test(msg)
  );
}

/** One hard reload after deploy when old hashed chunks 404. */
export function reloadOnceForStaleChunk(error) {
  if (typeof window === 'undefined' || !isChunkLoadError(error)) return false;
  try {
    if (sessionStorage.getItem(RELOAD_KEY) === '1') {
      sessionStorage.removeItem(RELOAD_KEY);
      return false;
    }
    sessionStorage.setItem(RELOAD_KEY, '1');
  } catch {
    // sessionStorage blocked — still try once via location reload flag in URL
  }
  window.location.reload();
  return true;
}

export function clearChunkReloadFlag() {
  try {
    sessionStorage.removeItem(RELOAD_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * React.lazy that recovers from post-deploy chunk 404s with a single reload.
 */
export function lazyWithRetry(factory) {
  return lazy(async () => {
    try {
      const mod = await factory();
      clearChunkReloadFlag();
      return mod;
    } catch (error) {
      if (reloadOnceForStaleChunk(error)) {
        return { default: () => null };
      }
      throw error;
    }
  });
}
