import { useState } from 'react';
import {
  FileText,
  Link as LinkIcon,
  Copy,
  Eye,
  Clock,
  CheckCircle2,
  XCircle,
  Check,
  RefreshCw,
  Plus,
  Share2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/lib/toast';

function formatDate(date) {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const STATUS_CONFIG = {
  pending: { label: 'Pending', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  partially_submitted: { label: 'Partially Submitted', color: 'bg-sky-100 text-sky-800 border-sky-200' },
  submitted: { label: 'Submitted', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  under_review: { label: 'Under Review', color: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  approved: { label: 'Approved', color: 'bg-green-100 text-green-800 border-green-200' },
  rejected: { label: 'Rejected', color: 'bg-rose-100 text-rose-800 border-rose-200' },
};

const ITEM_PILL_CONFIG = {
  pending: 'bg-slate-100 text-slate-600 border-slate-200',
  uploaded: 'bg-sky-50 text-sky-700 border-sky-300 font-semibold',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-300 font-semibold',
  rejected: 'bg-rose-50 text-rose-700 border-rose-300 font-semibold',
};

export default function DocumentRequestsList({
  requests = [],
  loading = false,
  onRefresh,
  onOpenReview,
  onRequestNew,
  customerMobile,
  customerName,
  leadId,
}) {
  const [copiedId, setCopiedId] = useState(null);
  const [copiedMsgId, setCopiedMsgId] = useState(null);

  const handleCopy = (url, id) => {
    if (!url) return;
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    toast.success('Upload link copied to clipboard!');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCopyMessage = (req) => {
    const name = req.customer_name || customerName || 'Customer';
    const lId = req.lead_id || leadId || '';
    const docs = (req.items || []).map((i) => `• ${i.document_title}`).join('\n');
    const text =
      `Dear ${name},\n\n` +
      `Immediate Salary has requested the following document(s) for your loan application (${lId}):\n\n` +
      `${docs}\n\n` +
      `👉 Please upload your documents using this secure link:\n` +
      `${req.upload_url}\n\n` +
      `Team Immediate Salary`;

    navigator.clipboard.writeText(text);
    setCopiedMsgId(req.id);
    toast.success('Customer message copied to clipboard!');
    setTimeout(() => setCopiedMsgId(null), 2000);
  };

  if (!loading && (!requests || requests.length === 0)) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-center space-y-3">
        <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center mx-auto">
          <FileText className="w-5 h-5" />
        </div>
        <div className="max-w-md mx-auto">
          <h4 className="text-sm font-bold text-slate-800">No Document Requests Sent</h4>
          <p className="text-xs text-slate-500 mt-1">
            Need documents from this customer? Click below to generate a secure upload link.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          onClick={onRequestNew}
          className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs h-8 px-4"
        >
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          Request Documents
        </Button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-slate-700" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
            Customer Document Requests ({requests.length})
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onRefresh}
            disabled={loading}
            className="h-7 text-xs px-2 text-slate-600 hover:text-slate-900"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={onRequestNew}
            className="h-7 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white px-3"
          >
            <Plus className="w-3.5 h-3.5 mr-1" />
            New Request
          </Button>
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {requests.map((req) => {
          const statusCfg = STATUS_CONFIG[req.status] || STATUS_CONFIG.pending;
          const items = req.items || [];
          const uploadedCount = items.filter((i) => i.status === 'uploaded' || i.status === 'approved').length;

          return (
            <div key={req.id} className="p-4 hover:bg-slate-50/50 transition-colors space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-slate-900">
                    Request #{req.id}
                  </span>
                  <Badge className={`${statusCfg.color} border text-[11px]`}>
                    {statusCfg.label}
                  </Badge>
                  {req.is_expired && (
                    <Badge variant="destructive" className="text-[10px]">
                      Expired
                    </Badge>
                  )}
                  <span className="text-xs text-slate-300">•</span>
                  <span className="text-xs text-slate-500">
                    {formatDate(req.created_at)}
                  </span>
                  {req.requested_by_name && (
                    <span className="text-xs text-slate-500">
                      by <strong className="text-slate-700">{req.requested_by_name}</strong>
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopy(req.upload_url, req.id)}
                    className="h-7 text-xs font-medium text-slate-700 px-2.5"
                  >
                    {copiedId === req.id ? (
                      <Check className="w-3 h-3 text-emerald-600 mr-1" />
                    ) : (
                      <Copy className="w-3 h-3 mr-1" />
                    )}
                    Copy Link
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopyMessage(req)}
                    className="h-7 text-xs font-medium text-slate-700 px-2.5"
                  >
                    {copiedMsgId === req.id ? (
                      <Check className="w-3 h-3 text-emerald-600 mr-1" />
                    ) : (
                      <Share2 className="w-3 h-3 mr-1" />
                    )}
                    Copy Message
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    onClick={() => onOpenReview(req)}
                    className="h-7 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white px-3"
                  >
                    <Eye className="w-3 h-3 mr-1" />
                    Review ({uploadedCount}/{items.length})
                  </Button>
                </div>
              </div>

              {/* Items pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {items.map((item) => {
                  const pillClass = ITEM_PILL_CONFIG[item.status] || ITEM_PILL_CONFIG.pending;
                  return (
                    <span
                      key={item.id}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] ${pillClass}`}
                      title={`${item.document_title}: ${item.status}`}
                    >
                      {item.status === 'approved' && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                      {item.status === 'rejected' && <XCircle className="w-3 h-3 text-rose-600" />}
                      {item.status === 'uploaded' && <Eye className="w-3 h-3 text-sky-600" />}
                      {item.status === 'pending' && <Clock className="w-3 h-3 text-slate-400" />}
                      <span>{item.document_title}</span>
                    </span>
                  );
                })}
              </div>

              {/* Customer Notes */}
              {req.customer_notes && (
                <p className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded border border-slate-100">
                  <span className="font-semibold text-slate-700">Note:</span> {req.customer_notes}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
