/**
 * Detect CRIF identity fraud signals: dual PAN, DOB mismatch, multi phone/email/name.
 */

function clipStr(v) {
  return String(v == null ? '' : v).trim();
}

/** Normalize PAN for uniqueness compare. */
export function normalizePan(value) {
  return clipStr(value).toUpperCase().replace(/\s+/g, '');
}

/**
 * Parse many DOB shapes to YYYY-MM-DD (UTC calendar day), or null.
 * Supports ISO, DD-MM-YYYY, DD/MM/YYYY, YYYYMMDD.
 */
export function normalizeDobKey(value) {
  const raw = clipStr(value);
  if (!raw) return null;

  // ISO / datetime
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
    const d = new Date(raw);
    if (!Number.isNaN(d.getTime())) {
      const y = d.getUTCFullYear();
      const m = String(d.getUTCMonth() + 1).padStart(2, '0');
      const day = String(d.getUTCDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }
  }

  // DD-MM-YYYY or DD/MM/YYYY
  const dmy = raw.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (dmy) {
    const day = dmy[1].padStart(2, '0');
    const m = dmy[2].padStart(2, '0');
    const y = dmy[3];
    return `${y}-${m}-${day}`;
  }

  // YYYYMMDD
  if (/^\d{8}$/.test(raw)) {
    return `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
  }

  const d = new Date(raw);
  if (!Number.isNaN(d.getTime())) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  return null;
}

/** Display DOB as DD-MM-YYYY when possible. */
export function formatDobDisplay(value) {
  const key = normalizeDobKey(value);
  if (!key) return clipStr(value) || '—';
  const [y, m, d] = key.split('-');
  return `${d}-${m}-${y}`;
}

function itemRaw(item) {
  return item?.value ?? item;
}

function uniquePansFromItems(items) {
  const seen = new Set();
  const out = [];
  for (const item of Array.isArray(items) ? items : []) {
    const pan = normalizePan(itemRaw(item));
    if (!pan || pan.length < 10) continue;
    if (seen.has(pan)) continue;
    seen.add(pan);
    out.push(pan);
  }
  return out;
}

function uniqueDobsFromItems(items) {
  const seen = new Set();
  const out = [];
  for (const item of Array.isArray(items) ? items : []) {
    const key = normalizeDobKey(itemRaw(item));
    if (!key) continue;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(key);
  }
  return out;
}

function uniquePhonesFromItems(items) {
  const seen = new Set();
  const out = [];
  for (const item of Array.isArray(items) ? items : []) {
    const digits = String(itemRaw(item) || '').replace(/\D/g, '');
    const phone = digits.length >= 10 ? digits.slice(-10) : '';
    if (!phone) continue;
    if (seen.has(phone)) continue;
    seen.add(phone);
    out.push(phone);
  }
  return out;
}

function uniqueEmailsFromItems(items) {
  const seen = new Set();
  const out = [];
  for (const item of Array.isArray(items) ? items : []) {
    const email = clipStr(itemRaw(item)).toLowerCase();
    if (!email || !email.includes('@')) continue;
    if (email === 'na' || email.startsWith('nomail@')) continue;
    if (seen.has(email)) continue;
    seen.add(email);
    out.push(email);
  }
  return out;
}

function uniqueNamesFromItems(items) {
  const seen = new Set();
  const out = [];
  for (const item of Array.isArray(items) ? items : []) {
    const name = clipStr(itemRaw(item))
      .replace(/\s+/g, ' ')
      .toUpperCase();
    if (!name || name.length < 2) continue;
    if (seen.has(name)) continue;
    seen.add(name);
    out.push(name);
  }
  return out;
}

/**
 * Map CRIF identity_variations list items for UI (value + reported_date).
 */
export function mapVariationItems(items, { max = 40 } = {}) {
  const out = [];
  for (const item of Array.isArray(items) ? items : []) {
    const value = clipStr(itemRaw(item));
    if (!value) continue;
    out.push({
      value,
      reported_date: item?.reported_date ? String(item.reported_date) : null,
    });
    if (out.length >= max) break;
  }
  return out;
}

/**
 * @param {{
 *   pans?: unknown[],
 *   dobs?: unknown[],
 *   phones?: unknown[],
 *   emails?: unknown[],
 *   names?: unknown[],
 *   aadhaarDob?: string|null,
 * }} input
 */
export function detectCrifIdentityFlags({
  pans,
  dobs,
  phones,
  emails,
  names,
  aadhaarDob,
} = {}) {
  const uniquePans = uniquePansFromItems(pans);
  const uniqueDobs = uniqueDobsFromItems(dobs);
  const uniquePhones = uniquePhonesFromItems(phones);
  const uniqueEmails = uniqueEmailsFromItems(emails);
  const uniqueNames = uniqueNamesFromItems(names);
  const aadhaarDobKey = normalizeDobKey(aadhaarDob);

  const dualPan = uniquePans.length >= 2;
  const multiPhone = uniquePhones.length >= 3;
  const multiEmail = uniqueEmails.length >= 3;
  const multiName = uniqueNames.length >= 3;

  let dobMismatch = false;
  if (uniqueDobs.length >= 2) {
    dobMismatch = true;
  } else if (aadhaarDobKey && uniqueDobs.length >= 1) {
    dobMismatch = uniqueDobs.some((d) => d !== aadhaarDobKey);
  }

  return {
    dualPan,
    dobMismatch,
    multiPhone,
    multiEmail,
    multiName,
    hasFlags: dualPan || dobMismatch || multiPhone || multiEmail || multiName,
    pans: uniquePans,
    dobs: uniqueDobs,
    phones: uniquePhones,
    emails: uniqueEmails,
    names: uniqueNames,
    aadhaarDob: aadhaarDobKey ? formatDobDisplay(aadhaarDobKey) : null,
    aadhaarDobKey,
  };
}
