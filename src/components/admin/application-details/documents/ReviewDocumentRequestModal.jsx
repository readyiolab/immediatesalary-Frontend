import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import {
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  MessageCircle,
  Link as LinkIcon,
  Copy,
  ExternalLink,
  Loader2,
  AlertTriangle,
  User,
  Check,
} from 'lucide-react';
import { adminAPI } from '@/lib/api';
import { toast } from '@/lib/toast';

function formatBytes(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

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
  pending: { label: 'Pending Upload', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  partially_submitted: { label: 'Partially Uploaded', color: 'bg-sky-100 text-sky-800 border-sky-200' },
  submitted: { label: 'Customer Submitted', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  under_review: { label: 'Under Review', color: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  approved: { label: 'Approved', color: 'bg-green-100 text-green-800 border-green-200' },
  rejected: { label: 'Rejected', color: 'bg-rose-100 text-rose-800 border-rose-200' },
};

const ITEM_STATUS_CONFIG = {
  pending: { label: 'Pending', color: 'bg-slate-100 text-slate-700' },
  uploaded: { label: 'Uploaded', color: 'bg-sky-100 text-sky-800 font-semibold' },
  approved: { label: 'Approved', color: 'bg-emerald-100 text-emerald-800 font-semibold' },
  rejected: { label: 'Rejected', color: 'bg-rose-100 text-rose-800 font-semibold' },
};

export default function ReviewDocumentRequestModal({
  open,
  onClose,
  request,
  onViewFile,
  onUpdated,
}) {
  const [rejectingItemId, setRejectingItemId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (!request) return null;

  const items = request.items || [];
  const statusCfg = STATUS_CONFIG[request.status] || STATUS_CONFIG.pending;

  const handleApproveItem = async (itemId) => {
    try {
      setActionLoading(true);
      await adminAPI.updateDocumentRequestItemStatus(request.id, itemId, {
        status: 'approved',
      });
      toast.success('Document marked as Approved');
      if (onUpdated) onUpdated();
    } catch (err) {
      toast.error(err?.message || 'Failed to approve item');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectItem = async (itemId) => {
    if (!rejectReason.trim()) {
      toast.error('Please enter a rejection reason');
      return;
    }
    try {
      setActionLoading(true);
      await adminAPI.updateDocumentRequestItemStatus(request.id, itemId, {
        status: 'rejected',
        rejectionReason: rejectReason.trim(),
      });
      toast.success('Document marked as Rejected');
      setRejectingItemId(null);
      setRejectReason('');
      if (onUpdated) onUpdated();
    } catch (err) {
      toast.error(err?.message || 'Failed to reject item');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateRequestStatus = async (nextStatus) => {
    try {
      setActionLoading(true);
      await adminAPI.updateDocumentRequestStatus(request.id, {
        status: nextStatus,
      });
      toast.success(`Request marked as ${nextStatus.replace('_', ' ')}`);
      if (onUpdated) onUpdated();
    } catch (err) {
      toast.error(err?.message || 'Failed to update status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCopyLink = () => {
    if (!request.upload_url) return;
    navigator.clipboard.writeText(request.upload_url);
    setCopiedLink(true);
    toast.success('Upload link copied!');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyMessage = () => {
    const text =
      `Dear ${request.customer_name || 'Customer'},\n\n` +
      `Reminder from Immediate Salary regarding requested documents for loan application (${request.lead_id || ''}):\n\n` +
      `👉 Please upload your documents using this secure link:\n` +
      `${request.upload_url}\n\n` +
      `Team Immediate Salary`;

    navigator.clipboard.writeText(text);
    toast.success('Customer message copied to clipboard!');
  };

  return (
    <Dialog open={open} onOpenChange={(val) => !val && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-0 gap-0 border-slate-200">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 bg-slate-50 flex items-start justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <DialogTitle className="text-base font-bold text-slate-900">
                Document Request #{request.id}
              </DialogTitle>
              <Badge className={`${statusCfg.color} border text-xs`}>
                {statusCfg.label}
              </Badge>
              {request.is_expired && (
                <Badge variant="destructive" className="text-xs">
                  Expired
                </Badge>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Customer: <span className="font-semibold text-slate-700">{request.customer_name || '—'}</span> ({request.customer_mobile}) • Application: <span className="font-semibold text-slate-700">{request.lead_id || `ID #${request.loan_application_id}`}</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopyLink}
              className="h-8 text-xs font-medium"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 mr-1 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
              Copy Link
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopyMessage}
              className="h-8 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Copy className="w-3.5 h-3.5 mr-1" />
              Copy Message
            </Button>
          </div>
        </div>

        {/* Info Strip */}
        <div className="px-5 py-3 bg-slate-100/60 border-b border-slate-200 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <span>Requested by: <strong className="text-slate-800">{request.requested_by_name || 'Credit Manager'}</strong></span>
            <span>Created: <strong className="text-slate-800">{formatDate(request.created_at)}</strong></span>
            <span>Expires: <strong className="text-slate-800">{formatDate(request.expires_at)}</strong></span>
          </div>
          {request.submitted_at && (
            <span className="text-emerald-700 font-medium">
              Submitted: {formatDate(request.submitted_at)}
            </span>
          )}
        </div>

        {/* Customer / Admin Notes */}
        {(request.customer_notes || request.admin_notes) && (
          <div className="p-4 bg-amber-50/50 border-b border-amber-100 text-xs space-y-1">
            {request.customer_notes && (
              <p className="text-slate-700">
                <strong className="text-amber-900 font-semibold">Note to customer:</strong> {request.customer_notes}
              </p>
            )}
            {request.admin_notes && (
              <p className="text-slate-600 italic">
                <strong className="text-slate-800 font-semibold">Internal note:</strong> {request.admin_notes}
              </p>
            )}
          </div>
        )}

        {/* Document Items List */}
        <div className="p-5 space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Requested Documents ({items.length})
          </h4>

          <div className="space-y-2.5">
            {items.map((item) => {
              const itemCfg = ITEM_STATUS_CONFIG[item.status] || ITEM_STATUS_CONFIG.pending;
              const isRejecting = rejectingItemId === item.id;

              return (
                <div
                  key={item.id}
                  className="p-3.5 rounded-lg border border-slate-200 bg-white hover:border-slate-300 transition-colors space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="text-xs font-bold text-slate-800">
                          {item.document_title}
                        </span>
                        <Badge className={`${itemCfg.color} text-[10px] px-1.5 py-0`}>
                          {itemCfg.label}
                        </Badge>
                      </div>
                      {item.description && (
                        <p className="text-[11px] text-slate-500 mt-0.5 ml-6">
                          {item.description}
                        </p>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.view_url && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            if (onViewFile) {
                              onViewFile(item.document_title, item.view_url, item.file_format);
                            } else {
                              window.open(item.view_url, '_blank');
                            }
                          }}
                          className="h-7 text-xs font-semibold px-2.5 text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="w-3.5 h-3.5 mr-1" />
                          View File
                        </Button>
                      )}

                      {item.status === 'uploaded' && (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            disabled={actionLoading}
                            onClick={() => handleApproveItem(item.id)}
                            className="h-7 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white px-2.5"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                            Approve
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={actionLoading}
                            onClick={() => {
                              setRejectingItemId(item.id);
                              setRejectReason('');
                            }}
                            className="h-7 text-xs font-bold text-rose-600 border-rose-200 hover:bg-rose-50 px-2.5"
                          >
                            <XCircle className="w-3.5 h-3.5 mr-1" />
                            Reject
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Upload details */}
                  {item.document_url && (
                    <div className="ml-6 flex items-center gap-3 text-[11px] text-slate-500 bg-slate-50 p-2 rounded border border-slate-100">
                      <span>File: <strong className="text-slate-700">{item.file_name || 'Uploaded document'}</strong></span>
                      {item.file_size ? <span>Size: {formatBytes(item.file_size)}</span> : null}
                      <span>Uploaded: {formatDate(item.uploaded_at)}</span>
                    </div>
                  )}

                  {/* Rejection notice if any */}
                  {item.rejection_reason && (
                    <div className="ml-6 p-2 rounded bg-rose-50 border border-rose-200 text-rose-800 text-[11px]">
                      <strong>Rejection reason:</strong> {item.rejection_reason}
                    </div>
                  )}

                  {/* Rejection input prompt */}
                  {isRejecting && (
                    <div className="ml-6 p-3 rounded-lg bg-rose-50/70 border border-rose-200 space-y-2 mt-2">
                      <label className="text-xs font-semibold text-rose-900">
                        Specify reason for rejecting this document:
                      </label>
                      <Input
                        placeholder="e.g. Document is blurry, or bank statement is older than 3 months"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        className="h-8 text-xs bg-white border-rose-300"
                        autoFocus
                      />
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setRejectingItemId(null);
                            setRejectReason('');
                          }}
                          className="h-7 text-xs"
                        >
                          Cancel
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          disabled={actionLoading || !rejectReason.trim()}
                          onClick={() => handleRejectItem(item.id)}
                          className="h-7 text-xs bg-rose-600 hover:bg-rose-700 text-white font-bold"
                        >
                          Confirm Rejection
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer with Overall Request Status Actions */}
        <DialogFooter className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">Update Request:</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={actionLoading || request.status === 'under_review'}
              onClick={() => handleUpdateRequestStatus('under_review')}
              className="h-8 text-xs font-semibold"
            >
              Under Review
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={actionLoading || request.status === 'approved'}
              onClick={() => handleUpdateRequestStatus('approved')}
              className="h-8 text-xs font-semibold text-emerald-700 border-emerald-300 hover:bg-emerald-50"
            >
              Approve All
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={actionLoading || request.status === 'rejected'}
              onClick={() => handleUpdateRequestStatus('rejected')}
              className="h-8 text-xs font-semibold text-rose-700 border-rose-300 hover:bg-rose-50"
            >
              Reject Request
            </Button>
          </div>

          <Button
            type="button"
            size="sm"
            onClick={onClose}
            className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold h-8 px-4"
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
