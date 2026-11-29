const BLOB_TTL_MS = 10 * 60 * 1000;
const BLOB_CACHE_MAX = 24;
const blobCache = new Map();

export function canOpenDirect(url) {
  if (!url || typeof url !== 'string') return false;
  if (url.startsWith('blob:')) return false;
  if (!/^https?:\/\//i.test(url)) return false;
  if (/X-Amz-Algorithm=/i.test(url) || /X-Amz-Signature=/i.test(url)) return true;
  if (/res\.cloudinary\.com/i.test(url)) return true;
  if (/amazonaws\.com/i.test(url) && /\/selfies\//i.test(url) && !/X-Amz-/i.test(url)) return true;
  return false;
}

export function preferredViewUrl(record, fallback) {
  if (!record || typeof record !== 'object') return fallback || null;
  return record.view_url || record.display_url || fallback || null;
}

function touch(key, entry) {
  blobCache.delete(key);
  blobCache.set(key, entry);
}

export function getCachedBlobUrl(key) {
  if (!key) return null;
  const entry = blobCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > BLOB_TTL_MS) {
    URL.revokeObjectURL(entry.url);
    blobCache.delete(key);
    return null;
  }
  touch(key, entry);
  return entry.url;
}

export function rememberBlobUrl(key, blob) {
  const existing = blobCache.get(key);
  if (existing) {
    URL.revokeObjectURL(existing.url);
    blobCache.delete(key);
  }
  const url = URL.createObjectURL(blob);
  blobCache.set(key, { url, ts: Date.now() });
  while (blobCache.size > BLOB_CACHE_MAX) {
    const oldest = blobCache.keys().next().value;
    const old = blobCache.get(oldest);
    if (old) URL.revokeObjectURL(old.url);
    blobCache.delete(oldest);
  }
  return url;
}

export function openLoadingTab() {
  const tab = window.open('', '_blank');
  if (!tab) return null;
  try {
    tab.document.write(
      '<!doctype html><title>Opening document</title><body style="font-family:system-ui,sans-serif;padding:24px;color:#334155">Opening document…</body>'
    );
    tab.document.close();
  } catch {
    /* tab may already be navigating */
  }
  return tab;
}

export function showInTab(tab, url) {
  if (!tab || tab.closed) {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }
  tab.location.replace(url);
  try {
    tab.opener = null;
  } catch {
    /* ignore */
  }
}

export async function openBlobInTab(cacheKey, loadBlob) {
  const cached = getCachedBlobUrl(cacheKey);
  const tab = openLoadingTab();
  if (!tab) {
    const error = new Error('Pop-up blocked. Allow pop-ups to view this document.');
    error.code = 'POPUP_BLOCKED';
    throw error;
  }
  if (cached) {
    showInTab(tab, cached);
    return tab;
  }
  try {
    const blob = await loadBlob();
    if (blob?.type && blob.type.includes('json')) {
      const text = await blob.text();
      let message = 'Failed to open document';
      try {
        const json = JSON.parse(text);
        message = json.message || message;
      } catch {
        /* keep default */
      }
      throw new Error(message);
    }
    const blobUrl = rememberBlobUrl(cacheKey, blob);
    showInTab(tab, blobUrl);
    return tab;
  } catch (error) {
    try {
      tab.close();
    } catch {
      /* ignore */
    }
    throw error;
  }
}
