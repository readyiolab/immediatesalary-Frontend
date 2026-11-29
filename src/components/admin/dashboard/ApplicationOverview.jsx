import { useNavigate } from 'react-router-dom';
import { applicationDetailPath } from '@/utils/applicationRef';
import { StatusBadge } from '@/utils/statusUtils';

function formatMoney(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return '—';
  return `₹${n.toLocaleString('en-IN')}`;
}

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function initials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'U';
  return ((parts[0][0] || '') + (parts[1]?.[0] || '')).toUpperCase();
}

function purposeLabel(purpose) {
  if (!purpose) return 'Personal loan';
  return String(purpose).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function StatusPill({ status }) {
  return <StatusBadge status={status} />;
}

export default function ApplicationOverview({ applications = [], loading = false }) {
  const navigate = useNavigate();
  const rows = Array.isArray(applications) ? applications.slice(0, 6) : [];

  return (
    <div className="bg-white rounded-lg border border-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_rgba(15,23,42,0.04)] overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
        <h3 className="text-base font-semibold text-slate-900">Application Overview</h3>
        <button
          type="button"
          onClick={() => navigate('/admin/applications')}
          className="h-8 px-3 rounded-lg bg-[#2B2B2B] text-white text-xs font-medium hover:bg-[#1A1A1A] transition-colors"
        >
          View All Applications
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-left">
          <thead>
            <tr className="border-b border-slate-100">
              {['Application ID', 'Customer', 'Status', 'Product', 'Applied', 'Due Date', 'Amount', 'Action'].map(
                (h) => (
                  <th
                    key={h}
                    className="px-5 py-3 text-[11px] font-medium text-slate-400 whitespace-nowrap"
                  >
                    {h}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [1, 2, 3, 4].map((i) => (
                <tr key={i} className="border-b border-slate-50">
                  <td colSpan={8} className="px-5 py-4">
                    <div className="h-8 rounded-md bg-slate-50 animate-pulse" />
                  </td>
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-5 py-10 text-center text-sm text-slate-400">
                  No recent applications
                </td>
              </tr>
            ) : (
              rows.map((app) => {
                const name = app.full_name || 'Customer';
                const amount = app.approved_amount || app.principal_amount || app.disbursement_amount;
                const appRef = app.loan_account_number || app.lead_id || app.id;
                return (
                  <tr key={app.id || appRef} className="border-b border-slate-50 last:border-0">
                    <td className="px-5 py-3.5 text-sm text-slate-700 whitespace-nowrap tabular-nums">
                      {appRef || '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5 min-w-[140px]">
                        <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 text-[11px] font-semibold flex items-center justify-center shrink-0">
                          {initials(name)}
                        </div>
                        <span className="text-sm font-medium text-slate-900 truncate">{name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusPill status={app.application_status} />
                    </td>
                    <td className="px-5 py-3.5 text-sm text-slate-700 whitespace-nowrap">
                      {purposeLabel(app.purpose)}
                    </td>
                    <td className="px-5 py-3.5 text-sm text-slate-600 whitespace-nowrap">
                      {formatDate(app.submitted_at || app.created_at)}
                    </td>
                    <td className="px-5 py-3.5 text-sm text-slate-600 whitespace-nowrap">
                      {formatDate(app.due_date)}
                    </td>
                    <td className="px-5 py-3.5 text-sm font-medium text-slate-900 whitespace-nowrap tabular-nums">
                      {formatMoney(amount)}
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => navigate(applicationDetailPath(app))}
                        className="h-8 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
