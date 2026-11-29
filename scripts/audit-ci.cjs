/**
 * Frontend production audit CI — fail on high/critical except xlsx (no npm fix).
 */
const { spawnSync } = require('child_process');

const ALLOWED_GHSA = new Set([
  'GHSA-4r6h-8v6p-xvw6',
  'GHSA-5pgg-2g8v-p4x9',
]);

const result = spawnSync('npm', ['audit', '--omit=dev', '--json'], {
  encoding: 'utf8',
  shell: true,
  maxBuffer: 20 * 1024 * 1024,
});

let report;
try {
  report = JSON.parse(result.stdout || '{}');
} catch (err) {
  console.error('Failed to parse npm audit JSON:', err.message);
  process.exit(1);
}

const extractGhsa = (s) => {
  const m = String(s || '').match(/GHSA-[a-z0-9-]+/i);
  return m ? m[0].replace(/^ghsa-/i, 'GHSA-') : null;
};

const blocking = [];
const allowed = [];

for (const [name, info] of Object.entries(report.vulnerabilities || {})) {
  const severity = String(info.severity || '').toLowerCase();
  if (severity !== 'high' && severity !== 'critical') continue;

  const via = Array.isArray(info.via) ? info.via : [];
  const allIds = [
    ...new Set(
      via
        .flatMap((v) => {
          if (typeof v === 'string') return [extractGhsa(v)];
          if (v && typeof v === 'object') return [extractGhsa(v.url), extractGhsa(v.ghsa)];
          return [];
        })
        .filter(Boolean)
    ),
  ];

  const onlyAllowed = allIds.length > 0 && allIds.every((id) => ALLOWED_GHSA.has(id));
  const pkgAllowed = name === 'xlsx' && (onlyAllowed || allIds.length === 0);

  if (onlyAllowed || pkgAllowed) {
    allowed.push({ name, severity, ids: allIds });
    continue;
  }

  blocking.push({ name, severity, ids: allIds, fixAvailable: info.fixAvailable });
}

if (allowed.length) {
  console.log('Allowed high/critical (documented no npm fix):');
  for (const a of allowed) console.log(`  - ${a.name} (${a.severity}) ${a.ids.join(', ')}`);
}

if (blocking.length) {
  console.error('\nBlocking high/critical vulnerabilities:');
  for (const b of blocking) {
    console.error(`  - ${b.name} [${b.severity}] ${b.ids.join(', ')}`);
  }
  process.exit(1);
}

console.log('\nAudit CI passed.');
process.exit(0);
