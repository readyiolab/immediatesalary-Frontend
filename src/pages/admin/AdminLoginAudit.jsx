import { useCallback, useEffect, useRef, useState } from 'react';
import { adminAPI } from '@/lib/api';
import { getApiErrorMessage } from '@/lib/apiErrorMessage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const IST = 'Asia/Kolkata';

const EMPTY_FILTERS = {
  search: '',
  role: '',
  outcome: '',
  eventType: '',
  method: '',
  ip: '',
  country: '',
  region: '',
  city: '',
  device: '',
  from: '',
  to: '',
  sort: 'latest',
  suspicious: '',
};

const EVENT_LABELS = {
  LOGIN_CHALLENGE_CREATED: 'Login started (OTP/2FA sent)',
  TWO_FACTOR_SUCCESS: 'Login successful (2FA OK)',
  TWO_FACTOR_FAILURE: 'Wrong 2FA code',
  TWO_FACTOR_ENROLLED: '2FA set up',
  TWO_FACTOR_DISABLED: '2FA turned off',
  TWO_FACTOR_RESET: '2FA reset',
  NEW_DEVICE_DETECTED: 'New device / browser',
  SUSPICIOUS_LOGIN: 'Flagged login',
  LOGOUT: 'Logged out',
  LOGIN_SUCCESS: 'Login successful',
  LOGIN_FAILURE: 'Login failed',
  ACCOUNT_LOCKED: 'Account locked',
  SESSION_REVOKED: 'Session revoked',
};

const OUTCOME_LABELS = {
  success: 'Successful',
  failure: 'Failed',
  challenged: 'Waiting for 2FA',
};

const EVENT_FILTER_OPTIONS = [
  ['', 'All events'],
  ['LOGIN_CHALLENGE_CREATED', EVENT_LABELS.LOGIN_CHALLENGE_CREATED],
  ['TWO_FACTOR_SUCCESS', EVENT_LABELS.TWO_FACTOR_SUCCESS],
  ['TWO_FACTOR_FAILURE', EVENT_LABELS.TWO_FACTOR_FAILURE],
  ['TWO_FACTOR_ENROLLED', EVENT_LABELS.TWO_FACTOR_ENROLLED],
  ['NEW_DEVICE_DETECTED', EVENT_LABELS.NEW_DEVICE_DETECTED],
  ['SUSPICIOUS_LOGIN', EVENT_LABELS.SUSPICIOUS_LOGIN],
  ['LOGIN_SUCCESS', EVENT_LABELS.LOGIN_SUCCESS],
  ['LOGIN_FAILURE', EVENT_LABELS.LOGIN_FAILURE],
  ['LOGOUT', EVENT_LABELS.LOGOUT],
  ['ACCOUNT_LOCKED', EVENT_LABELS.ACCOUNT_LOCKED],
];

const OUTCOME_FILTER_OPTIONS = [
  ['', 'All outcomes'],
  ['success', OUTCOME_LABELS.success],
  ['failure', OUTCOME_LABELS.failure],
  ['challenged', OUTCOME_LABELS.challenged],
];

const selectClass = 'h-10 rounded-md border border-slate-200 bg-white px-3 text-sm';

function formatIst(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return `${d.toLocaleString('en-IN', {
    timeZone: IST,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })} IST`;
}

/** Convert an IST calendar date (YYYY-MM-DD) to a UTC ISO bound for the API. */
function istDayBound(dateStr, endOfDay) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const istOffsetMs = (5 * 60 + 30) * 60 * 1000;
  // Midnight / end-of-day on that IST calendar date, expressed in UTC.
  const localWall = endOfDay
    ? Date.UTC(y, m - 1, d, 23, 59, 59, 999)
    : Date.UTC(y, m - 1, d, 0, 0, 0, 0);
  return new Date(localWall - istOffsetMs).toISOString();
}

function toAuditQuery(filters) {
  const query = { ...filters };
  if (filters.from) query.from = istDayBound(filters.from, false);
  if (filters.to) query.to = istDayBound(filters.to, true);
  return query;
}

function eventLabel(code) {
  if (!code) return '—';
  return EVENT_LABELS[code] || String(code).replaceAll('_', ' ');
}

function outcomeLabel(code) {
  if (!code) return '—';
  return OUTCOME_LABELS[code] || code;
}

function roleLabel(code) {
  if (!code) return '—';
  return String(code).replaceAll('_', ' ');
}

export default function AdminLoginAudit() {
  const [summary, setSummary] = useState(null);
  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 25, totalPages: 1, total: 0 });
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [error, setError] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const requestId = useRef(0);

  const loadAudit = useCallback(async (nextPage, queryFilters) => {
    const currentRequestId = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const auditRes = await adminAPI.getSecurityAudit({
        ...toAuditQuery(queryFilters),
        page: nextPage,
        limit: 25,
      });
      if (currentRequestId !== requestId.current) return;
      if (auditRes.status === 1) {
        setEvents(auditRes.data?.events || []);
        setPagination(auditRes.data?.pagination || { page: nextPage, limit: 25, totalPages: 1, total: 0 });
      }
    } catch (err) {
      if (currentRequestId === requestId.current) throw err;
    } finally {
      if (currentRequestId === requestId.current) setLoading(false);
    }
  }, []);

  const loadOverview = useCallback(async () => {
    try {
      const [summaryRes, sessionRes] = await Promise.all([
        adminAPI.getSecuritySummary(),
        adminAPI.getSecuritySessions(),
      ]);
      if (summaryRes.status === 1) setSummary(summaryRes.data);
      if (sessionRes.status === 1) setSessions(sessionRes.data?.sessions || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load security overview.'));
    }
  }, []);

  useEffect(() => {
    loadAudit(page, appliedFilters).catch((err) => setError(getApiErrorMessage(err, 'Could not load login audit.')));
  }, [page, appliedFilters, loadAudit]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const apply = (e) => {
    e.preventDefault();
    setPage(1);
    setAppliedFilters({ ...filters });
    setSelected(null);
  };

  const openEvent = async (id) => {
    const res = await adminAPI.getSecurityEvent(id);
    if (res.status === 1) setSelected(res.data?.event || null);
  };

  const revoke = async (sessionId) => {
    if (!reason || reason.trim().length < 8) {
      setError('Enter a reason of at least 8 characters before revoking a session.');
      return;
    }
    await adminAPI.revokeSecuritySession(sessionId, reason.trim());
    setReason('');
    await Promise.all([loadAudit(page, appliedFilters), loadOverview()]);
  };

  const cards = [
    { label: 'Attempts (24h)', value: summary?.attempts },
    { label: 'Successful', value: summary?.success },
    { label: 'Failed', value: summary?.failed },
    { label: 'Locked', value: summary?.locked },
    { label: 'Not enrolled', value: summary?.mandatoryNotEnrolled },
    { label: 'Active sessions', value: summary?.activeSessions },
    {
      label: 'Suspicious',
      value: summary?.suspicious,
      hint: 'New device or flagged login (24h)',
    },
    { label: '2FA changes', value: summary?.twoFactorChanges },
  ];
  const currentPage = pagination.page || page;
  const pageLimit = pagination.limit || 25;
  const totalEvents = pagination.total || 0;
  const firstEvent = totalEvents ? (currentPage - 1) * pageLimit + 1 : 0;
  const lastEvent = Math.min(currentPage * pageLimit, totalEvents);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-slate-900">Login audit</h1>
      <p className="text-sm text-slate-500">All times shown in Indian Standard Time (IST).</p>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map(({ label, value, hint }) => (
          <div key={label} className="rounded-lg border border-slate-200 bg-white p-3">
            <p className="text-[11px] uppercase tracking-wide text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900">{value ?? '—'}</p>
            {hint ? <p className="mt-1 text-[11px] leading-snug text-slate-500">{hint}</p> : null}
          </div>
        ))}
      </div>
      <form onSubmit={apply} className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-white p-3 md:grid-cols-4">
        <Input placeholder="User or event" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
        <Input placeholder="Role" value={filters.role} onChange={(e) => setFilters({ ...filters, role: e.target.value })} />
        <select
          className={selectClass}
          aria-label="Outcome"
          value={filters.outcome}
          onChange={(e) => setFilters({ ...filters, outcome: e.target.value })}
        >
          {OUTCOME_FILTER_OPTIONS.map(([value, label]) => (
            <option key={value || 'all-outcomes'} value={value}>{label}</option>
          ))}
        </select>
        <Input placeholder="Auth method" value={filters.method} onChange={(e) => setFilters({ ...filters, method: e.target.value })} />
        <Input placeholder="IP address" value={filters.ip} onChange={(e) => setFilters({ ...filters, ip: e.target.value })} />
        <Input placeholder="Country" value={filters.country} onChange={(e) => setFilters({ ...filters, country: e.target.value })} />
        <Input placeholder="Region" value={filters.region} onChange={(e) => setFilters({ ...filters, region: e.target.value })} />
        <Input placeholder="City" value={filters.city} onChange={(e) => setFilters({ ...filters, city: e.target.value })} />
        <Input placeholder="Device, browser, or OS" value={filters.device} onChange={(e) => setFilters({ ...filters, device: e.target.value })} />
        <select
          className={selectClass}
          aria-label="Event type"
          value={filters.eventType}
          onChange={(e) => setFilters({ ...filters, eventType: e.target.value })}
        >
          {EVENT_FILTER_OPTIONS.map(([value, label]) => (
            <option key={value || 'all-events'} value={value}>{label}</option>
          ))}
        </select>
        <Input
          type="date"
          aria-label="From date (IST)"
          title="From date (IST)"
          value={filters.from}
          onChange={(e) => setFilters({ ...filters, from: e.target.value })}
        />
        <Input
          type="date"
          aria-label="To date (IST)"
          title="To date (IST)"
          value={filters.to}
          onChange={(e) => setFilters({ ...filters, to: e.target.value })}
        />
        <select
          className={selectClass}
          aria-label="Sort order"
          value={filters.sort}
          onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
        >
          <option value="latest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={filters.suspicious === '1'}
            onChange={(e) => setFilters({ ...filters, suspicious: e.target.checked ? '1' : '' })}
          />
          New device / flagged only
        </label>
        <Button type="submit">Apply</Button>
      </form>
      <div className="overflow-auto rounded-lg border border-slate-200 bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2">When (IST)</th>
              <th className="px-3 py-2">Account</th>
              <th className="px-3 py-2">Role</th>
              <th className="px-3 py-2">Event</th>
              <th className="px-3 py-2">Outcome</th>
              <th className="px-3 py-2">Location</th>
            </tr>
          </thead>
          <tbody>
            {events.length === 0 ? (
              <tr>
                <td className="px-3 py-6 text-slate-500" colSpan={6}>
                  {loading ? 'Loading login events…' : 'No login events match these filters.'}
                </td>
              </tr>
            ) : events.map((event) => (
              <tr
                key={event.id}
                className="cursor-pointer border-t border-slate-100 hover:bg-slate-50"
                onClick={() => openEvent(event.id)}
              >
                <td className="px-3 py-2 text-xs whitespace-nowrap">{formatIst(event.created_at)}</td>
                <td className="px-3 py-2">{event.account_label || event.admin_id || 'Unknown'}</td>
                <td className="px-3 py-2 capitalize">{roleLabel(event.role_code)}</td>
                <td className="px-3 py-2">
                  <div>{eventLabel(event.event_type)}</div>
                  <div className="text-[11px] text-slate-400">{event.event_type}</div>
                </td>
                <td className="px-3 py-2">{outcomeLabel(event.outcome)}</td>
                <td className="px-3 py-2">
                  {event.location_status === 'approximate'
                    ? [event.city, event.region, event.country].filter(Boolean).join(', ')
                    : 'Location unavailable'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Button type="button" variant="outline" disabled={loading || page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          Previous
        </Button>
        <span>
          Page {currentPage} of {pagination.totalPages || 1} · Showing {firstEvent}–{lastEvent} of {totalEvents}
          {loading ? ' · Loading…' : ''}
        </span>
        <Button
          type="button"
          variant="outline"
          disabled={loading || page >= (pagination.totalPages || 1)}
          onClick={() => setPage((p) => p + 1)}
        >
          Next
        </Button>
      </div>
      {selected ? (
        <section className="rounded-lg border border-slate-200 bg-white p-4 text-sm">
          <h2 className="font-semibold text-slate-900">{eventLabel(selected.event_type)}</h2>
          <p className="mt-0.5 text-[11px] text-slate-400">{selected.event_type}</p>
          <p className="mt-2 text-slate-600">When: {formatIst(selected.created_at)}</p>
          <p className="mt-1 text-slate-600">Outcome: {outcomeLabel(selected.outcome)}</p>
          <p className="mt-1 text-slate-600">
            {selected.location_status === 'approximate'
              ? `Approximate location: ${[selected.city, selected.region, selected.country].filter(Boolean).join(', ')}`
              : 'Location is unavailable. This is not a GPS coordinate.'}
          </p>
          <p className="mt-1 text-slate-600">
            IP {selected.ip_address || 'unavailable'} · {selected.browser_name || 'Unknown browser'} on{' '}
            {selected.os_name || 'Unknown OS'}
          </p>
          {selected.failure_category ? <p className="mt-1">Failure: {selected.failure_category}</p> : null}
          {selected.reason ? <p className="mt-1">Reason: {selected.reason}</p> : null}
        </section>
      ) : null}
      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold text-slate-900">Active sessions</h2>
        <Input
          className="mt-2 max-w-md"
          placeholder="Reason for revoke (required)"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <ul className="mt-3 divide-y divide-slate-100 text-sm">
          {sessions.map((session) => (
            <li key={session.session_id} className="flex flex-wrap items-center justify-between gap-3 py-2">
              <div className="min-w-0 space-y-0.5">
                <p className="font-medium text-slate-900">
                  {session.email || session.admin_id} · {session.ip_address || 'IP unavailable'} ·{' '}
                  {session.browser_name || 'Unknown browser'}
                </p>
                <p className="text-[11px] text-slate-500">
                  Login: {formatIst(session.login_at)}
                  {session.last_activity_at ? ` · Last active: ${formatIst(session.last_activity_at)}` : ''}
                </p>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={() => revoke(session.session_id)}>
                Revoke
              </Button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
