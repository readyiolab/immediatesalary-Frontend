/**
 * Credit Manager shareable login UTM helpers (customer SPA).
 * Persist first-touch params across landing → /login.
 */

const STORAGE_KEY = 'cmUtmAttribution';

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];

function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function buildCmShareLoginUrl(admin) {
  const id = admin?.id;
  if (!id) return '';
  const nameSlug = slugify(admin.fullName || admin.full_name || admin.username || admin.email || `cm-${id}`);
  const params = new URLSearchParams({
    utm_source: 'cm',
    utm_medium: 'share',
    utm_campaign: String(id),
    utm_content: nameSlug || `cm-${id}`,
  });
  return `${window.location.origin}/login?${params.toString()}`;
}

export function canShareCmUtmLink(admin) {
  const role = String(admin?.role_code || admin?.role || '')
    .trim()
    .toLowerCase();
  return ['credit_manager', 'super_admin', 'org_admin'].includes(role);
}

/** Read utm_* from a URLSearchParams / location.search string and return a plain object. */
export function parseUtmFromSearch(search) {
  const params =
    typeof search === 'string'
      ? new URLSearchParams(search.startsWith('?') ? search : `?${search}`)
      : search instanceof URLSearchParams
        ? search
        : new URLSearchParams();
  const out = {};
  for (const key of UTM_KEYS) {
    const v = params.get(key);
    if (v) out[key] = String(v).trim().slice(0, 128);
  }
  return out;
}

export function persistUtmAttribution(utm) {
  if (!utm || !Object.keys(utm).length) return;
  try {
    const existing = readUtmAttribution() || {};
    // First-touch in this browser session: keep already-stored keys
    const merged = { ...utm, ...existing };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  } catch {
    /* ignore quota / private mode */
  }
}

export function readUtmAttribution() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const out = {};
    for (const key of UTM_KEYS) {
      if (parsed[key]) out[key] = String(parsed[key]).trim().slice(0, 128);
    }
    return Object.keys(out).length ? out : null;
  } catch {
    return null;
  }
}

/** Payload fields for POST /auth/login (UTM attribution) */
export function utmRegisterPayload(utm = readUtmAttribution()) {
  if (!utm) return {};
  const payload = {};
  for (const key of UTM_KEYS) {
    if (utm[key]) payload[key] = utm[key];
  }
  if (String(utm.utm_source || '').toLowerCase() === 'cm' && /^\d+$/.test(String(utm.utm_campaign || ''))) {
    payload.acquiredByAdminId = Number(utm.utm_campaign);
  }
  return payload;
}
