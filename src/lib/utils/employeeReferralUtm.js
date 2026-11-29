/**
 * Employee / individual referral UTM helpers (separate from CM share).
 * Contract: utm_source=referral, utm_medium=employee, utm_campaign={slug}
 * Share URL: /r/{slug} (short) → login with UTM
 */

export const EMPLOYEE_REFERRAL_UTM_SOURCE = 'referral';
export const EMPLOYEE_REFERRAL_UTM_MEDIUM = 'employee';
const VISIT_ID_KEY = 'referralVisitId';
const CLICK_LOGGED_PREFIX = 'referralClickLogged:';

export function buildEmployeeReferralLoginPath(campaignSlug, displayName) {
  const slug = String(campaignSlug || '').trim();
  if (!slug) return '';
  const params = new URLSearchParams({
    utm_source: EMPLOYEE_REFERRAL_UTM_SOURCE,
    utm_medium: EMPLOYEE_REFERRAL_UTM_MEDIUM,
    utm_campaign: slug,
  });
  const content = String(displayName || '').trim().slice(0, 120);
  if (content) params.set('utm_content', content);
  return `/login?${params.toString()}`;
}

export function buildEmployeeReferralShortPath(campaignSlug) {
  const slug = String(campaignSlug || '').trim();
  if (!slug) return '';
  return `/r/${encodeURIComponent(slug)}`;
}

export function buildEmployeeReferralLoginUrl(campaignSlug, displayName, origin = window.location.origin) {
  const path = buildEmployeeReferralLoginPath(campaignSlug, displayName);
  if (!path) return '';
  return `${String(origin || '').replace(/\/$/, '')}${path}`;
}

/** Canonical shareable URL (short redirect). */
export function buildEmployeeReferralShareUrl(campaignSlug, origin = window.location.origin) {
  const path = buildEmployeeReferralShortPath(campaignSlug);
  if (!path) return '';
  return `${String(origin || '').replace(/\/$/, '')}${path}`;
}

export function isEmployeeReferralUtm(utm = {}) {
  return (
    String(utm.utm_source || '').toLowerCase() === EMPLOYEE_REFERRAL_UTM_SOURCE &&
    String(utm.utm_medium || '').toLowerCase() === EMPLOYEE_REFERRAL_UTM_MEDIUM &&
    Boolean(String(utm.utm_campaign || '').trim())
  );
}

export function getOrCreateReferralVisitId() {
  try {
    let id = sessionStorage.getItem(VISIT_ID_KEY);
    if (id && id.length >= 8) return id.slice(0, 64);
    id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `rv_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(VISIT_ID_KEY, id);
    return id.slice(0, 64);
  } catch {
    return `rv_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`.slice(0, 64);
  }
}

export function hasLoggedReferralClick(campaignSlug) {
  try {
    return sessionStorage.getItem(`${CLICK_LOGGED_PREFIX}${campaignSlug}`) === '1';
  } catch {
    return false;
  }
}

export function markReferralClickLogged(campaignSlug) {
  try {
    sessionStorage.setItem(`${CLICK_LOGGED_PREFIX}${campaignSlug}`, '1');
  } catch {
    /* ignore */
  }
}
