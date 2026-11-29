import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Flag, RefreshCw, ShieldAlert, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { useApplicationContext } from '../context/ApplicationContext';
import { adminAPI } from '@/lib/api';
import { cn } from '@/lib/utils';
import { detectCrifIdentityFlags, mapVariationItems, normalizeDobKey } from '@/lib/utils/crifIdentityFlags';
import { applicationDetailPath } from '@/utils/applicationRef';
import {
  explainBand,
  explainDecision,
  explainVerificationStatus,
  explainDisposition,
  explainReasonCode,
  explainRule,
  explainIdType,
  formatApplicationStatus,
  formatCheckFinishedMessage,
} from '@/lib/utils/fraudPlainLanguage';

/** Removed from scoring — hide on old assessments */
const HIDDEN_CODES = new Set(['MISSING_DEVICE']);
const HIDDEN_RULES = new Set(['MISSING_DEVICE']);

const WHAT_THIS_MEANS =
  'We look for the same bank account, PAN, mobile, Aadhaar, or UAN used on another customer’s loan. If we find a match, those other loan IDs appear below so you can open and compare them.';

function parseJson(value, fallback) {
  if (value == null) return fallback;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function BureauVariationBlock({ title, items, highlight = false, aadhaarDobKey = null }) {
  if (!Array.isArray(items) || items.length === 0) return null;
  return (
    <div className="min-w-0 space-y-1">
      <p className="text-[11px] text-slate-500">
        {title}{' '}
        <span className="tabular-nums text-slate-400">({items.length})</span>
      </p>
      <ul className="max-h-28 space-y-0.5 overflow-auto">
        {items.map((item, i) => {
          const raw = item?.value ?? item;
          let rowTone = 'text-slate-700';
          if (highlight) {
            rowTone = 'text-rose-800';
          } else if (aadhaarDobKey) {
            const key = normalizeDobKey(raw);
            rowTone =
              key && key === aadhaarDobKey ? 'text-emerald-800' : 'text-rose-800';
          }
          return (
            <li key={`${title}-${i}`} className={cn('text-[11px] leading-snug', rowTone)}>
              <span className="font-medium break-words">{raw}</span>
              {item?.reported_date ? (
                <span className="ml-1.5 text-[10px] tabular-nums text-slate-400">
                  {String(item.reported_date)}
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function bandTone(band) {
  const b = String(band || '').toUpperCase();
  if (b === 'CONFIRMED' || b === 'HIGH') return 'bg-rose-50 text-rose-950 border-rose-200';
  if (b === 'MEDIUM') return 'bg-amber-50 text-amber-950 border-amber-200';
  return 'bg-slate-50 text-slate-800 border-slate-200';
}

function loanKey(m) {
  return String(m?.lead_id || m?.loan_application_id || '').trim();
}

function dedupeLoans(list) {
  const out = [];
  const seen = new Set();
  for (const m of list || []) {
    const key = loanKey(m);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(m);
  }
  return out;
}

function collectLinkedLoans(bundle, details, rules) {
  const fromApi = Array.isArray(bundle?.linkedLoans) ? bundle.linkedLoans : [];
  const fromDetails = Array.isArray(details?.matchingLans) ? details.matchingLans : [];
  const fromRules = (Array.isArray(rules) ? rules : []).flatMap((r) =>
    Array.isArray(r?.matchingApps) ? r.matchingApps : []
  );
  return dedupeLoans([...fromApi, ...fromDetails, ...fromRules]);
}

/** Peer hits whose LANs are not already in the linked-loans list */
function extraPeerHits(identityMatches, linkedLoans) {
  const known = new Set((linkedLoans || []).map(loanKey).filter(Boolean));
  return Object.entries(identityMatches || []).filter(([, peers]) => {
    if (!Array.isArray(peers) || peers.length === 0) return false;
    return peers.some((p) => {
      const key = loanKey(p);
      return key && !known.has(key);
    });
  });
}

const REVIEW_ACTIONS = [
  { action: 'confirm', label: 'This is fraud', disposition: 'confirmed_fraud' },
  { action: 'suspect', label: 'Looks suspicious', disposition: 'suspected_fraud' },
  { action: 'false_positive', label: 'Wrong alert (not a problem)', disposition: 'false_positive' },
  { action: 'clear', label: 'Customer is genuine', disposition: 'verified_legitimate' },
  { action: 'further_investigation', label: 'Need more checks', disposition: 'further_investigation' },
];

function LinkedLoanCard({ loan, emphasize }) {
  const ref = loan.lead_id || loan.loan_application_id;
  if (!ref) return null;
  const path = `${applicationDetailPath(ref)}?tab=fraud`;
  return (
    <Link
      to={path}
      className={cn(
        'group block rounded-xl border bg-white px-4 py-3 transition-colors',
        emphasize
          ? 'border-rose-200 hover:border-rose-300 hover:bg-rose-50/50'
          : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className={cn(
              'text-base font-semibold tracking-tight truncate group-hover:underline underline-offset-2',
              emphasize ? 'text-rose-900' : 'text-slate-900'
            )}
          >
            {ref}
          </p>
          {loan.full_name ? (
            <p className="mt-0.5 truncate text-sm text-slate-700">{loan.full_name}</p>
          ) : null}
          <p className="mt-1 text-xs text-slate-500">
            {formatApplicationStatus(loan.application_status)}
            {loan.customer_code ? ` · ${loan.customer_code}` : ''}
          </p>
          {loan.link_reason ? (
            <p className={cn('mt-1.5 text-xs font-medium', emphasize ? 'text-rose-800' : 'text-slate-600')}>
              {loan.link_reason}
            </p>
          ) : null}
          {loan.rejection_reason ? (
            <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{loan.rejection_reason}</p>
          ) : null}
        </div>
        <ExternalLink
          className={cn(
            'mt-1 h-4 w-4 shrink-0',
            emphasize ? 'text-rose-400 group-hover:text-rose-700' : 'text-slate-400 group-hover:text-slate-600'
          )}
        />
      </div>
    </Link>
  );
}

export default function FraudTab() {
  const {
    applicationId,
    loanApp,
    bureauDetail,
    kyc_details,
    setMessage,
    setError,
  } = useApplicationContext();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [bundle, setBundle] = useState(null);
  const [remark, setRemark] = useState('');
  /** Slim CRIF identity only — never loads full raw_report_json for Fraud */
  const [identityVariations, setIdentityVariations] = useState(null);

  const applicationRef = loanApp?.application_number || applicationId;

  const load = useCallback(async () => {
    if (!applicationId) return;
    setLoading(true);
    try {
      const res = await adminAPI.getApplicationFraud(applicationId);
      if (res?.status === 1) setBundle(res.data);
      else setBundle(null);
    } catch (err) {
      setError?.(err?.message || 'Could not load the fraud check');
    } finally {
      setLoading(false);
    }
  }, [applicationId]); // eslint-disable-line react-hooks/exhaustive-deps -- setError is stable; avoid reload loops

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!applicationId) return;
      setLoading(true);
      try {
        const res = await adminAPI.getApplicationFraud(applicationId);
        if (cancelled) return;
        if (res?.status === 1) setBundle(res.data);
        else setBundle(null);
      } catch (err) {
        if (!cancelled) setError?.(err?.message || 'Could not load the fraud check');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [applicationId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (bureauDetail?.identity_variations) {
        setIdentityVariations(bureauDetail.identity_variations);
        return;
      }
      if (!applicationRef) {
        setIdentityVariations(null);
        return;
      }
      try {
        const res = await adminAPI.getCreditBureauIdentity(applicationRef);
        if (cancelled) return;
        setIdentityVariations(
          res?.status === 1 ? res.data?.identity_variations || null : null
        );
      } catch {
        if (!cancelled) setIdentityVariations(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [applicationRef, bureauDetail?.identity_variations]);

  const identity = identityVariations;
  const identityFlags = detectCrifIdentityFlags({
    pans: identity?.pans,
    dobs: identity?.dobs,
    phones: identity?.phones,
    emails: identity?.emails,
    names: identity?.names,
    aadhaarDob: kyc_details?.aadhaar_dob,
  });

  const hasBureauVariations =
    identity &&
    [identity.names, identity.phones, identity.emails, identity.pans, identity.dobs].some(
      (list) => Array.isArray(list) && list.length > 0
    );

  const rerun = async () => {
    if (!applicationId || busy) return;
    setBusy(true);
    try {
      const res = await adminAPI.rerunApplicationFraud(applicationId, {
        dualPan: identityFlags.dualPan,
        dobMismatch: identityFlags.dobMismatch,
        multiPhone: identityFlags.multiPhone,
        multiEmail: identityFlags.multiEmail,
        multiName: identityFlags.multiName,
        bureauPans: identityFlags.pans,
        bureauDobs: identityFlags.dobs,
        bureauPhones: identityFlags.phones,
        bureauEmails: identityFlags.emails,
        bureauNames: identityFlags.names,
        aadhaarDob: identityFlags.aadhaarDobKey || identityFlags.aadhaarDob,
      });
      if (res?.status === 1) {
        setBundle(res.data?.bundle || null);
        setMessage?.(formatCheckFinishedMessage(res.data?.result));
      }
    } catch (err) {
      setError?.(err?.message || 'Could not run the fraud check again');
    } finally {
      setBusy(false);
    }
  };

  const review = async (item) => {
    const latest = bundle?.assessments?.[0];
    if (!latest?.id || busy) return;
    setBusy(true);
    try {
      await adminAPI.reviewFraudAssessment(latest.id, {
        action: item.action,
        disposition: item.disposition,
        remark,
      });
      setMessage?.(`Saved: ${item.label}`);
      setRemark('');
      await load();
    } catch (err) {
      setError?.(err?.message || 'Could not save your decision');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
        <Spinner className="h-5 w-5" /> Loading fraud check…
      </div>
    );
  }

  const latest = bundle?.assessments?.[0] || null;
  const details = parseJson(latest?.details, {});
  const reasonCodes = (parseJson(latest?.reason_codes, []) || []).filter(
    (c) => !HIDDEN_CODES.has(String(c || '').toUpperCase())
  );
  const rules = (parseJson(latest?.triggered_rules, []) || []).filter(
    (r) => !HIDDEN_RULES.has(String(r?.rule || '').toUpperCase())
  );
  const identityMatches = bundle?.identityMatches || {};
  const bandInfo = explainBand(latest?.band);
  const plainReasons = reasonCodes.map((c) => explainReasonCode(c)).filter(Boolean);
  const plainRules = rules.map((r) => ({
    ...explainRule(r),
    matchingApps: Array.isArray(r?.matchingApps) ? r.matchingApps : [],
  }));
  const linkedLoans = collectLinkedLoans(bundle, details, rules);
  const peerExtras = extraPeerHits(identityMatches, linkedLoans);
  const dispositionLabel = explainDisposition(latest?.review_disposition);
  const hasMatches = linkedLoans.length > 0;

  return (
    <div className="animate-in fade-in space-y-5 duration-300">
      {/* 1. Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <ShieldAlert className="h-4 w-4 text-rose-600" />
            Fraud check
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Loan{' '}
            <span className="font-semibold text-slate-800">{loanApp?.lead_id || applicationId}</span>
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 text-xs"
          onClick={rerun}
          disabled={busy}
        >
          <RefreshCw className={cn('h-3.5 w-3.5', busy && 'animate-spin')} />
          Check again
        </Button>
      </div>

      {!latest ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-4">
            <p className="text-sm font-semibold text-slate-900">Same details on other loans</p>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{WHAT_THIS_MEANS}</p>
          </div>
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/80 px-4 py-10 text-center text-sm text-slate-500">
            No fraud check yet. Tap{' '}
            <span className="font-semibold text-slate-700">Check again</span> to look for matching loans.
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* 2. What this means */}
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-4">
            <p className="text-sm font-semibold text-slate-900">Same details on other loans</p>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{WHAT_THIS_MEANS}</p>
            <p
              className={cn(
                'mt-2 text-sm font-medium',
                hasMatches ? 'text-rose-800' : 'text-slate-500'
              )}
            >
              {hasMatches
                ? `We found ${linkedLoans.length} other loan${linkedLoans.length === 1 ? '' : 's'} sharing details with this customer — open each one before you decide.`
                : 'No other loan found sharing these details yet.'}
            </p>
          </div>

          {/* 3. Linked loans — primary */}
          <div>
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <p className="text-sm font-semibold text-slate-900">Other loans to review</p>
              {hasMatches ? (
                <span className="text-xs font-semibold tabular-nums text-rose-800">
                  {linkedLoans.length}
                </span>
              ) : null}
            </div>
            {hasMatches ? (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {linkedLoans.map((loan) => (
                  <LinkedLoanCard key={loanKey(loan)} loan={loan} emphasize />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                No other loan found sharing bank or identity details with this customer.
              </div>
            )}
          </div>

          {/* Extra peer LANs only when they add something not already listed */}
          {peerExtras.length > 0 ? (
            <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
              <p className="mb-2 text-xs font-semibold text-slate-700">Also matched by type</p>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {peerExtras.map(([type, peers]) => {
                  const known = new Set(linkedLoans.map(loanKey));
                  const extra = peers.filter((p) => {
                    const key = loanKey(p);
                    return key && !known.has(key);
                  });
                  if (!extra.length) return null;
                  return (
                    <div key={type} className="text-xs text-slate-700">
                      <span className="font-medium text-slate-800">{explainIdType(type)}: </span>
                      {extra.slice(0, 4).map((p, i) => {
                        const ref = p.lead_id || p.loan_application_id;
                        return (
                          <span key={i}>
                            {i > 0 ? ', ' : ''}
                            <Link
                              to={`${applicationDetailPath(ref)}?tab=fraud`}
                              className="font-semibold text-rose-800 underline underline-offset-2"
                            >
                              {ref}
                            </Link>
                          </span>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* 4. Compact risk strip */}
          <div
            className={cn(
              'flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border px-4 py-3',
              bandTone(latest.band)
            )}
          >
            <Badge variant="outline" className="border-current/15 bg-white/70 text-[11px] font-semibold">
              {bandInfo.title}
            </Badge>
            <span className="text-sm font-semibold tabular-nums">Score {latest.risk_score}/100</span>
            <span className="hidden h-4 w-px bg-current/15 sm:block" aria-hidden />
            <span className="text-xs">
              <span className="opacity-60">Next: </span>
              <span className="font-medium">{explainDecision(latest.decision)}</span>
            </span>
            <span className="text-xs">
              <span className="opacity-60">Status: </span>
              <span className="font-medium">{explainVerificationStatus(latest.verification_status)}</span>
            </span>
            {dispositionLabel ? (
              <span className="text-xs">
                <span className="opacity-60">Decision: </span>
                <span className="font-medium">{dispositionLabel}</span>
              </span>
            ) : null}
            <p className="w-full text-xs leading-relaxed opacity-80">{bandInfo.meaning}</p>
            {plainReasons.length > 0 ? (
              <ul className="w-full space-y-0.5 border-t border-current/10 pt-2">
                {plainReasons.slice(0, 4).map((line, i) => (
                  <li key={i} className="flex gap-1.5 text-xs">
                    <span className="opacity-40">•</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          {/* 5. Why flagged */}
          {plainRules.length > 0 ? (
            <div>
              <p className="mb-2 text-sm font-semibold text-slate-900">Why we flagged this</p>
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                {plainRules.map((r, i) => {
                  const ruleLoans = dedupeLoans(
                    (r.matchingApps || []).length ? r.matchingApps : linkedLoans
                  );
                  const showLinks = /bank|pan|mobile|aadhaar|uan|reference|linkage|same |bureau/i.test(
                    `${r.title} ${r.rule || ''}`
                  );
                  return (
                    <li key={i} className="px-4 py-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-sm font-medium text-slate-900">{r.title}</p>
                        {r.weight != null ? (
                          <span className="text-[10px] tabular-nums text-slate-400">+{r.weight}</span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{r.detail}</p>
                      {showLinks && ruleLoans.length > 0 ? (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {ruleLoans.slice(0, 6).map((m) => {
                            const ref = m.lead_id || m.loan_application_id;
                            return (
                              <Link
                                key={loanKey(m)}
                                to={`${applicationDetailPath(ref)}?tab=fraud`}
                                className="inline-flex items-center rounded-md border border-rose-100 bg-rose-50/50 px-2 py-0.5 text-[11px] font-semibold text-rose-800 hover:bg-rose-50"
                              >
                                {ref}
                                <span className="ml-1 font-normal text-slate-500">
                                  ({formatApplicationStatus(m.application_status)})
                                </span>
                              </Link>
                            );
                          })}
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}

          {/* 6. Bureau variations — supporting, quieter */}
          {identityFlags.hasFlags ? (
            <div className="flex gap-2 rounded-lg border border-rose-100 bg-rose-50/40 px-3 py-2.5 text-xs text-rose-900">
              <Flag className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-70" />
              <div className="space-y-0.5">
                <p className="font-semibold">Credit report notes</p>
                {identityFlags.dualPan ? (
                  <p>More than one PAN: {identityFlags.pans.join(' · ')}</p>
                ) : null}
                {identityFlags.multiPhone ? (
                  <p>Many mobiles on report ({identityFlags.phones.length})</p>
                ) : null}
                {identityFlags.multiEmail ? (
                  <p>Many emails on report ({identityFlags.emails.length})</p>
                ) : null}
                {identityFlags.multiName ? (
                  <p>Many name variations on report ({identityFlags.names.length})</p>
                ) : null}
                {identityFlags.dobMismatch ? (
                  <p>
                    Date of birth mismatch
                    {identityFlags.aadhaarDob ? ` vs Aadhaar ${identityFlags.aadhaarDob}` : ''}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          {hasBureauVariations ? (
            <div className="rounded-xl border border-slate-100 bg-slate-50/50 px-4 py-3">
              <p className="text-xs font-medium text-slate-600">From the credit report</p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Extra names, phones, emails or PANs listed at the bureau
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <BureauVariationBlock
                  title="Names"
                  items={mapVariationItems(identity.names)}
                  highlight={identityFlags.multiName}
                />
                <BureauVariationBlock
                  title="Mobiles"
                  items={mapVariationItems(identity.phones)}
                  highlight={identityFlags.multiPhone}
                />
                <BureauVariationBlock
                  title="Emails"
                  items={mapVariationItems(identity.emails)}
                  highlight={identityFlags.multiEmail}
                />
                <BureauVariationBlock
                  title="PANs"
                  items={mapVariationItems(identity.pans)}
                  highlight={identityFlags.dualPan || (identityFlags.pans?.length || 0) >= 2}
                />
                <BureauVariationBlock
                  title="Dates of birth"
                  items={mapVariationItems(identity.dobs)}
                  aadhaarDobKey={identityFlags.aadhaarDobKey}
                />
              </div>
            </div>
          ) : null}

          {/* 7. Decision */}
          {latest.verification_status === 'pending' ? (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-white px-4 py-4">
              <p className="text-sm font-semibold text-slate-900">Your decision</p>
              <p className="text-xs text-slate-500">
                Choose what to do after you review the other loans above.
              </p>
              <textarea
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                placeholder="Add a short note for the file (optional)"
                className="min-h-[64px] w-full rounded-md border border-slate-200 px-2.5 py-2 text-xs"
              />
              <div className="flex flex-wrap gap-1.5">
                {REVIEW_ACTIONS.map((item) => (
                  <Button
                    key={item.action}
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 text-[11px]"
                    disabled={busy}
                    onClick={() => review(item)}
                  >
                    {item.label}
                  </Button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
