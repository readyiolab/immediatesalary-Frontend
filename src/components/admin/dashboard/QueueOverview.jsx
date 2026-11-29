import React from 'react';
import {
  Clock,
  FileText,
  Scale,
  UserCheck,
  CheckCircle,
  XCircle,
  Video,
  Banknote,
  Send,
  Sparkles,
  PenTool,
  ArrowUpRight,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const statusConfig = {
  draft: { title: 'Incomplete drafts', icon: Clock },
  submitted: { title: 'New applications', icon: FileText },
  under_review: { title: 'Under verification', icon: Clock },
  pending_eligibility: { title: 'Credit eligibility', icon: Scale },
  pending_pd: { title: 'Personal discussion', icon: UserCheck },
  recommended: { title: 'Recommended', icon: Sparkles },
  approved: { title: 'Approved loans', icon: CheckCircle },
  rejected: { title: 'Rejected applications', icon: XCircle },
  offer_rejected: { title: 'Offer declined', icon: XCircle },
  offer_sent: { title: 'Offer sent', icon: Send },
  offer_accepted: { title: 'Offer accepted', icon: CheckCircle },
  video_declaration_pending: { title: 'Video KYC pending', icon: Video },
  video_declaration_submitted: { title: 'Video under review', icon: Video },
  video_declaration_rejected: { title: 'Video KYC rejected', icon: XCircle },
  esign_completed: { title: 'Agreement signed', icon: PenTool },
  esign_pending: { title: 'E-sign pending', icon: PenTool },
  mandate_pending: { title: 'Mandate pending', icon: Clock },
  payment_pending: { title: 'Ready to disburse', icon: Banknote },
  disbursed: { title: 'Active loans', icon: CheckCircle },
};

const PRIORITY = [
  'submitted',
  'under_review',
  'pending_pd',
  'offer_sent',
  'video_declaration_pending',
  'esign_pending',
  'payment_pending',
  'approved',
];

function statusCode(status) {
  const n = String(status || '')
    .split('_')
    .map((p) => p.charAt(0).toUpperCase())
    .join('');
  return n.slice(0, 4) || 'APP';
}

export default function QueueOverview({ applications, loading = false }) {
  const navigate = useNavigate();
  const byStatus = applications?.byStatus || {};

  const rows = PRIORITY.map((status) => ({
    status,
    count: Number(byStatus[status] || 0),
    ...statusConfig[status],
  }))
    .filter((row) => row.count > 0)
    .slice(0, 4);

  const displayRows =
    rows.length > 0
      ? rows
      : PRIORITY.slice(0, 4).map((status) => ({
          status,
          count: 0,
          ...statusConfig[status],
        }));

  return (
    <div className="bg-white rounded-lg border border-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_rgba(15,23,42,0.04)] p-5 h-full">
      <div className="flex items-center justify-between gap-3 mb-2">
        <h3 className="text-base font-semibold text-slate-900">Application Pipeline</h3>
        <button
          type="button"
          onClick={() => navigate('/admin/applications')}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          See Details
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div>
        {loading ? (
          <div className="divide-y divide-slate-100">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="py-4">
                <div className="h-12 rounded-lg bg-slate-50 animate-pulse" />
              </div>
            ))}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {displayRows.map((row) => {
              const Icon = row.icon || FileText;
              return (
                <button
                  key={row.status}
                  type="button"
                  onClick={() => navigate(`/admin/applications?status=${row.status}`)}
                  className="w-full flex items-center gap-3 py-4 text-left hover:bg-slate-50/70 -mx-1 px-1 rounded-lg transition-colors"
                >
                  <div className="w-12 h-12 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-slate-700" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 truncate">{row.title}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{statusCode(row.status)}-{String(row.count).padStart(2, '0')}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {row.count} {row.count === 1 ? 'case' : 'cases'} in queue
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    {row.status === 'under_review' || row.status === 'video_declaration_pending' ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                        In Review
                      </span>
                    ) : (
                      <p className="text-sm font-semibold text-slate-900 tabular-nums">{row.count}</p>
                    )}
                    <p className="text-[11px] text-slate-400 mt-0.5">Open</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
