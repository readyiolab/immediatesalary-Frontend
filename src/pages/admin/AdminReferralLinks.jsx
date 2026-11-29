import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, Link2, Plus, RefreshCw, X } from 'lucide-react';
import { adminAPI } from '@/lib/api/admin';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import { buildEmployeeReferralShareUrl } from '@/lib/utils/employeeReferralUtm';
import { applicationDetailPath } from '@/utils/applicationRef';

function formatWhen(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString();
}

export default function AdminReferralLinks() {
  const [name, setName] = useState('');
  const [links, setLinks] = useState([]);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [banner, setBanner] = useState({ type: '', text: '' });
  const [copiedId, setCopiedId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [drill, setDrill] = useState(null);
  const [drillRows, setDrillRows] = useState([]);
  const [drillLoading, setDrillLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;
      const res = await adminAPI.listEmployeeReferralLinks(params);
      if (res?.status === 1) {
        setLinks(res.data?.links || []);
        setBanner({ type: '', text: '' });
      } else {
        setBanner({ type: 'error', text: res?.message || 'Failed to load referral links' });
      }
    } catch (err) {
      setBanner({
        type: 'error',
        text: err?.response?.data?.message || err?.message || 'Failed to load referral links',
      });
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate]);

  useEffect(() => {
    load();
  }, [load]);

  const createLink = async (event) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setBanner({ type: 'error', text: 'Enter a person name to generate a link' });
      return;
    }
    setCreating(true);
    try {
      const res = await adminAPI.createEmployeeReferralLink({ name: trimmed });
      if (res?.status === 1 && res.data?.link) {
        setName('');
        setBanner({ type: 'success', text: `Link created for ${res.data.link.displayName}` });
        await load();
      } else {
        setBanner({ type: 'error', text: res?.message || 'Could not create link' });
      }
    } catch (err) {
      setBanner({
        type: 'error',
        text: err?.response?.data?.message || err?.message || 'Could not create link',
      });
    } finally {
      setCreating(false);
    }
  };

  const copyLink = async (link) => {
    const url =
      buildEmployeeReferralShareUrl(link.campaignSlug) ||
      `${window.location.origin}${link.shortPath || ''}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(link.id);
      setTimeout(() => setCopiedId((id) => (id === link.id ? null : id)), 1600);
    } catch {
      setBanner({ type: 'error', text: 'Could not copy link' });
    }
  };

  const toggleStatus = async (link) => {
    const next = link.status === 'active' ? 'inactive' : 'active';
    setBusyId(link.id);
    try {
      const res = await adminAPI.updateEmployeeReferralLink(link.id, { status: next });
      if (res?.status === 1) {
        await load();
      } else {
        setBanner({ type: 'error', text: res?.message || 'Update failed' });
      }
    } catch (err) {
      setBanner({
        type: 'error',
        text: err?.response?.data?.message || err?.message || 'Update failed',
      });
    } finally {
      setBusyId(null);
    }
  };

  const openDrill = async (link, status) => {
    setDrill({ link, status });
    setDrillLoading(true);
    setDrillRows([]);
    try {
      const params = { status, limit: 50 };
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;
      const res = await adminAPI.listEmployeeReferralApplications(link.id, params);
      if (res?.status === 1) {
        setDrillRows(res.data?.applications || []);
      } else {
        setBanner({ type: 'error', text: res?.message || 'Failed to load applications' });
      }
    } catch (err) {
      setBanner({
        type: 'error',
        text: err?.response?.data?.message || err?.message || 'Failed to load applications',
      });
    } finally {
      setDrillLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-6 px-4 space-y-5 max-w-6xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 flex items-center gap-2">
            <Link2 className="w-5 h-5 text-slate-500" />
            Referral Link Generator
          </h1>
          <p className="text-sm text-slate-500 mt-1 max-w-2xl">
            Generate unique tracking links and monitor the funnel: clicks → login → draft → submitted
            applications. Counts are applications (not unique people) for draft/submitted.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 text-xs"
          onClick={load}
          disabled={loading}
        >
          <RefreshCw className={cn('w-3.5 h-3.5 mr-1.5', loading && 'animate-spin')} />
          Refresh
        </Button>
      </div>

      {banner.text ? (
        <div
          className={cn(
            'rounded-md border px-3 py-2 text-sm',
            banner.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-900'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
          )}
        >
          {banner.text}
        </div>
      ) : null}

      <form
        onSubmit={createLink}
        className="rounded-md border border-slate-200 bg-white p-4 flex flex-wrap items-end gap-3"
      >
        <div className="flex-1 min-w-[220px] space-y-1">
          <label htmlFor="referral-name" className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Person&apos;s name
          </label>
          <input
            id="referral-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Rahul"
            maxLength={120}
            className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm focus:outline-none focus:border-slate-400"
          />
        </div>
        <Button type="submit" className="h-9 text-xs" disabled={creating}>
          {creating ? (
            <Spinner size="sm" className="mr-1.5" />
          ) : (
            <Plus className="w-3.5 h-3.5 mr-1.5" />
          )}
          Generate link
        </Button>
      </form>

      <div className="rounded-md border border-slate-200 bg-white p-3 flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <label htmlFor="ref-from" className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            From
          </label>
          <input
            id="ref-from"
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="h-8 rounded-md border border-slate-200 px-2 text-xs"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="ref-to" className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            To
          </label>
          <input
            id="ref-to"
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="h-8 rounded-md border border-slate-200 px-2 text-xs"
          />
        </div>
        {(fromDate || toDate) && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 text-xs"
            onClick={() => {
              setFromDate('');
              setToDate('');
            }}
          >
            Clear dates
          </Button>
        )}
      </div>

      <div className="rounded-md border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[900px]">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide">Referral name</th>
                <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-right">Clicks</th>
                <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-right">Login</th>
                <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-right">Draft</th>
                <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-right">Submitted</th>
                <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide">Link</th>
                <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide">Status</th>
                <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-3 py-10 text-center text-slate-500">
                    <Spinner size="sm" className="inline-block mr-2" />
                    Loading…
                  </td>
                </tr>
              ) : links.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-10 text-center text-slate-500">
                    No referral links yet. Enter a name above to create one.
                  </td>
                </tr>
              ) : (
                links.map((link) => {
                  const url = buildEmployeeReferralShareUrl(link.campaignSlug);
                  return (
                    <tr key={link.id} className="border-b border-slate-100 last:border-0">
                      <td className="px-3 py-2.5 font-medium text-slate-900">
                        {link.displayName}
                        <p className="text-[11px] text-slate-400 font-normal">{link.campaignSlug}</p>
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums font-semibold text-slate-900">
                        {link.clickCount ?? 0}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-slate-800">
                        {link.loginCount ?? link.signupCount ?? 0}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          className="tabular-nums text-slate-800 font-medium underline-offset-2 hover:underline"
                          onClick={() => openDrill(link, 'draft')}
                        >
                          {link.draftCount ?? 0}
                        </button>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          className="tabular-nums text-slate-900 font-semibold underline-offset-2 hover:underline"
                          onClick={() => openDrill(link, 'submitted')}
                        >
                          {link.submittedCount ?? 0}
                        </button>
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="text-[11px] text-slate-500 max-w-[220px] truncate" title={url}>
                          {url}
                        </p>
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={cn(
                            'inline-flex rounded-md border px-1.5 py-0.5 text-[10px] font-semibold uppercase',
                            link.status === 'active'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-slate-200 bg-slate-50 text-slate-500'
                          )}
                        >
                          {link.status}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs mr-1.5"
                          onClick={() => copyLink(link)}
                        >
                          {copiedId === link.id ? (
                            <Check className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 mr-1" />
                          )}
                          {copiedId === link.id ? 'Copied' : 'Copy'}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs"
                          disabled={busyId === link.id}
                          onClick={() => toggleStatus(link)}
                        >
                          {link.status === 'active' ? 'Deactivate' : 'Activate'}
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {drill ? (
        <div className="rounded-md border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                {drill.link.displayName} · {drill.status === 'draft' ? 'Draft' : 'Submitted'} applications
              </h2>
              <p className="text-xs text-slate-500">Up to 50 rows for the selected date range</p>
            </div>
            <Button type="button" variant="ghost" size="sm" className="h-7" onClick={() => setDrill(null)}>
              <X className="w-4 h-4" />
            </Button>
          </div>
          {drillLoading ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              <Spinner size="sm" className="inline-block mr-2" />
              Loading…
            </p>
          ) : drillRows.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No applications in this slice.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm min-w-[640px]">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-2 py-2 text-[11px] font-semibold uppercase">Lead</th>
                    <th className="px-2 py-2 text-[11px] font-semibold uppercase">Customer</th>
                    <th className="px-2 py-2 text-[11px] font-semibold uppercase">Status</th>
                    <th className="px-2 py-2 text-[11px] font-semibold uppercase">Created</th>
                    <th className="px-2 py-2 text-[11px] font-semibold uppercase">Submitted</th>
                    <th className="px-2 py-2 text-[11px] font-semibold uppercase text-right">Open</th>
                  </tr>
                </thead>
                <tbody>
                  {drillRows.map((app) => (
                    <tr key={app.id} className="border-b border-slate-100 last:border-0">
                      <td className="px-2 py-2 text-xs font-mono text-slate-700">{app.leadId || app.id}</td>
                      <td className="px-2 py-2 text-xs text-slate-900">{app.fullName || '—'}</td>
                      <td className="px-2 py-2 text-xs capitalize text-slate-700">
                        {String(app.status || '').replace(/_/g, ' ')}
                      </td>
                      <td className="px-2 py-2 text-xs text-slate-500">{formatWhen(app.createdAt)}</td>
                      <td className="px-2 py-2 text-xs text-slate-500">{formatWhen(app.submittedAt)}</td>
                      <td className="px-2 py-2 text-right">
                        <Link
                          to={applicationDetailPath(app.leadId || app.id)}
                          className="text-xs font-semibold text-slate-700 underline-offset-2 hover:underline"
                        >
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
