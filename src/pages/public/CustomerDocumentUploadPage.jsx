import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import {
  ShieldCheck,
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  Clock,
  Lock,
  ArrowRight,
  Loader2,
  File,
  XCircle,
  Check,
  Camera,
  Image,
  CreditCard,
  Building2,
  Banknote,
  HelpCircle,
  PhoneCall,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { publicDocumentAPI } from '@/lib/api/publicDocument';
import { toast } from '@/lib/toast';

function formatBytes(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(date) {
  if (!date) return '';
  return new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getDocIcon(title = '', type = '') {
  const t = (title + ' ' + type).toLowerCase();
  if (t.includes('pan') || t.includes('aadhaar') || t.includes('identity') || t.includes('id') || t.includes('voter')) {
    return CreditCard;
  }
  if (t.includes('bank') || t.includes('statement') || t.includes('cheque') || t.includes('passbook')) {
    return Building2;
  }
  if (t.includes('salary') || t.includes('slip') || t.includes('payslip') || t.includes('income') || t.includes('itr')) {
    return Banknote;
  }
  return FileText;
}

export default function CustomerDocumentUploadPage() {
  const { token } = useParams();

  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState(null);
  const [requestData, setRequestData] = useState(null);

  // Uploading state per item ID: { [itemId]: { progress: number, uploading: boolean } }
  const [uploadState, setUploadState] = useState({});
  const [customerNotes, setCustomerNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  const fileInputRefs = useRef({});

  const fetchRequestDetails = async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const res = await publicDocumentAPI.getRequest(token);
      const data = res?.data || res;
      setRequestData(data);
      if (data.status === 'submitted' || data.status === 'approved' || data.status === 'under_review') {
        if (data.uploadedCount > 0 && data.uploadedCount === data.totalCount) {
          setSubmittedSuccess(true);
        }
      }
    } catch (err) {
      console.error('[CustomerDocumentUploadPage] Error loading request:', err);
      setError(err?.message || 'Invalid or expired document upload link');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequestDetails();
  }, [token]);

  const handleFileSelect = async (itemId, file) => {
    if (!file) return;

    // Validate size (15MB limit)
    const maxSize = 15 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error('File size exceeds the 15MB limit');
      return;
    }

    // Validate type (images + pdf)
    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
    ];
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      toast.error('Please upload a PDF or image (JPG, PNG, WEBP)');
      return;
    }

    try {
      setUploadState((prev) => ({
        ...prev,
        [itemId]: { progress: 10, uploading: true },
      }));

      const res = await publicDocumentAPI.uploadDocument(token, itemId, file, (progressEvent) => {
        if (progressEvent.total) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadState((prev) => ({
            ...prev,
            [itemId]: { progress: Math.min(percent, 95), uploading: true },
          }));
        }
      });

      toast.success(`${file.name} uploaded successfully!`);

      // Update local item status
      setRequestData((prev) => {
        if (!prev) return prev;
        const nextItems = prev.items.map((i) =>
          i.id === itemId
            ? {
                ...i,
                status: 'uploaded',
                file_name: file.name,
                file_size: file.size,
                uploaded_at: new Date(),
                rejection_reason: null,
              }
            : i
        );
        const uploadedCount = nextItems.filter((i) => i.status === 'uploaded' || i.status === 'approved').length;
        return {
          ...prev,
          items: nextItems,
          uploadedCount,
        };
      });
    } catch (err) {
      console.error('[CustomerDocumentUploadPage] Upload failed:', err);
      toast.error(err?.message || 'Failed to upload document. Please try again.');
    } finally {
      setUploadState((prev) => ({
        ...prev,
        [itemId]: { progress: 0, uploading: false },
      }));
    }
  };

  const handleSubmitAll = async () => {
    const uploadedCount = requestData?.items?.filter(
      (i) => i.status === 'uploaded' || i.status === 'approved'
    ).length || 0;

    if (uploadedCount === 0) {
      toast.error('Please upload at least one requested document before submitting');
      return;
    }

    try {
      setSubmitting(true);
      await publicDocumentAPI.submitDocuments(token, { customerNotes });
      setSubmittedSuccess(true);
      toast.success('All documents submitted successfully!');
    } catch (err) {
      toast.error(err?.message || 'Failed to submit documents');
    } finally {
      setSubmitting(false);
    }
  };

  // 1. Missing Token State (User navigated to /upload-docs without a token)
  if (!token) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-sm border border-slate-200 p-6 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold text-slate-900">Document Upload Portal</h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Please use the secure link sent to you by your Credit Manager via SMS or WhatsApp to upload documents for your loan application.
            </p>
          </div>
          <div className="pt-4 border-t border-slate-100 text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Immediate Salary • Secure Verification
          </div>
        </div>
      </div>
    );
  }

  // 2. Loading State
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-4">
        <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-3 animate-pulse">
          <Loader2 className="w-7 h-7 animate-spin" />
        </div>
        <h2 className="text-sm font-bold text-slate-800">Verifying secure link…</h2>
        <p className="text-[11px] text-slate-500 mt-0.5">Immediate Salary Digital Lending</p>
      </div>
    );
  }

  // 3. Error / Expired Link State
  if (error || !requestData) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-sm border border-slate-200 p-6 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <XCircle className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-bold text-slate-900">Link Expired or Invalid</h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              {error || 'This upload link has expired or is invalid. Please contact your Credit Manager to receive an updated link.'}
            </p>
          </div>
          <div className="pt-4 border-t border-slate-100 text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Immediate Salary
          </div>
        </div>
      </div>
    );
  }

  // 4. Submitted Success Screen
  if (submittedSuccess) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-sm border border-slate-200 p-6 sm:p-8 text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto ring-8 ring-emerald-50">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="space-y-1.5">
            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[11px] font-semibold px-2.5 py-0.5">
              Submission Received
            </Badge>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              Documents Submitted!
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Thank you, <strong className="text-slate-800">{requestData.customerName}</strong>. Your documents have been securely uploaded for application <strong className="text-slate-800">{requestData.leadId}</strong>.
            </p>
          </div>

          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 text-left space-y-2 text-xs">
            <div className="flex justify-between items-center text-slate-600">
              <span>Application ID</span>
              <strong className="text-slate-900 font-mono">{requestData.leadId}</strong>
            </div>
            <div className="flex justify-between items-center text-slate-600">
              <span>Uploaded</span>
              <strong className="text-emerald-700 font-semibold">{requestData.uploadedCount || requestData.totalCount} Documents</strong>
            </div>
            <div className="flex justify-between items-center text-slate-600">
              <span>Review Status</span>
              <span className="font-semibold text-indigo-600">Under Review</span>
            </div>
          </div>

          <div className="p-3 bg-emerald-50/70 rounded-xl border border-emerald-100 text-emerald-800 text-[11px] leading-relaxed text-left">
            ✨ Your Credit Manager has been notified and will verify the files. You will receive updates directly on SMS/WhatsApp.
          </div>

          <p className="text-[11px] text-slate-400">
            You may now safely close this browser window.
          </p>
        </div>
      </div>
    );
  }

  // 5. Main Mobile-First Upload Form
  const items = requestData.items || [];
  const uploadedCount = items.filter((i) => i.status === 'uploaded' || i.status === 'approved').length;
  const progressPercent = Math.round((uploadedCount / (items.length || 1)) * 100);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col items-center">
      <div className="w-full max-w-lg bg-white min-h-screen shadow-sm flex flex-col relative pb-32">

        {/* Sticky Mobile Header */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-4 py-3 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2.5">
            <img src="/app-icon-192.png" alt="Immediate Salary" className="h-9 w-9 rounded-lg object-contain" />
            <p className="text-[10px] text-slate-500 font-medium">Customer Upload Portal</p>
          </div>

          <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>256-Bit SSL</span>
          </div>
        </header>

        {/* Welcome & Loan Banner */}
        <div className="px-4 pt-4 pb-3 border-b border-slate-100 bg-gradient-to-b from-emerald-50/40 to-white">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-bold tracking-wide uppercase text-emerald-700 font-mono bg-emerald-100/70 px-2 py-0.5 rounded-md">
              Lead #{requestData.leadId}
            </span>
            <span className="text-[11px] text-slate-500 flex items-center gap-1">
              <Clock className="w-3 h-3 text-amber-600" />
              Till {formatDate(requestData.expiresAt)}
            </span>
          </div>

          <h2 className="text-base font-bold text-slate-900">
            Hi, {requestData.customerName || 'Customer'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Please upload the requested documents below using your phone camera or files to complete your loan review.
          </p>

          {/* Credit Manager Note */}
          {requestData.customerNotes && (
            <div className="mt-3 p-3 rounded-xl bg-amber-50/90 border border-amber-200 text-xs text-amber-950 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-amber-900">Note from Credit Manager:</p>
                <p className="text-amber-800 text-[11px] mt-0.5 leading-relaxed">{requestData.customerNotes}</p>
              </div>
            </div>
          )}

          {/* Progress Bar */}
          <div className="mt-3.5 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs font-semibold mb-1">
              <span className="text-slate-600">Upload Status</span>
              <span className="text-emerald-700 font-bold">
                {uploadedCount} of {items.length} Completed ({progressPercent}%)
              </span>
            </div>
            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-300 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Document Items List */}
        <div className="px-4 py-3 space-y-3 flex-1">
          {items.map((item, idx) => {
            const isUploaded = item.status === 'uploaded' || item.status === 'approved';
            const isRejected = item.status === 'rejected';
            const itemUploadState = uploadState[item.id] || {};
            const isItemUploading = Boolean(itemUploadState.uploading);
            const IconComponent = getDocIcon(item.document_title, item.document_type);

            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-3.5 transition-all bg-white shadow-xs ${
                  isUploaded
                    ? 'border-emerald-300/80 bg-emerald-50/20'
                    : isRejected
                    ? 'border-rose-300 bg-rose-50/20'
                    : 'border-slate-200'
                }`}
              >
                {/* Item Header */}
                <div className="flex items-start gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      isUploaded
                        ? 'bg-emerald-100 text-emerald-700'
                        : isRejected
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    <IconComponent className="w-5 h-5" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 flex-wrap">
                      <h3 className="text-xs font-bold text-slate-900 leading-tight">
                        {item.document_title}
                      </h3>
                      {item.is_required ? (
                        <span className="text-[10px] font-bold text-rose-600 bg-rose-50 border border-rose-200/80 px-1.5 py-0.2 rounded">
                          Required
                        </span>
                      ) : (
                        <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded">
                          Optional
                        </span>
                      )}
                    </div>
                    {item.description && (
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Rejection Alert */}
                {isRejected && item.rejection_reason && (
                  <div className="mt-2.5 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-[11px] text-rose-800 flex items-start gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="font-semibold text-rose-900">Correction Needed: </strong>
                      <span>{item.rejection_reason}</span>
                    </div>
                  </div>
                )}

                {/* Hidden File Input */}
                <input
                  type="file"
                  ref={(el) => (fileInputRefs.current[item.id] = el)}
                  className="hidden"
                  accept="image/*,application/pdf"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileSelect(item.id, file);
                    e.target.value = '';
                  }}
                  disabled={isItemUploading}
                />

                {/* State: Uploading */}
                {isItemUploading && (
                  <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
                      <span className="flex items-center gap-1.5 text-emerald-700">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Uploading…
                      </span>
                      <span className="text-slate-500">{itemUploadState.progress || 10}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 transition-all duration-200"
                        style={{ width: `${itemUploadState.progress || 10}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* State: Uploaded */}
                {isUploaded && !isItemUploading && (
                  <div className="mt-3 space-y-2">
                    <div className="p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200/90 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {item.file_name || 'Document Attached'}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            {item.file_size ? `${formatBytes(item.file_size)} • ` : ''}
                            {formatDate(item.uploaded_at)}
                          </p>
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRefs.current[item.id]?.click()}
                        className="h-7 text-[11px] font-semibold text-slate-700 hover:bg-white bg-white shrink-0 px-2.5 border-slate-200"
                      >
                        Change
                      </Button>
                    </div>
                  </div>
                )}

                {/* State: Not Uploaded (Pending or Rejected) */}
                {!isUploaded && !isItemUploading && (
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => fileInputRefs.current[item.id]?.click()}
                      className={`w-full py-3 px-3 rounded-xl border border-dashed text-center flex flex-col items-center justify-center gap-1 transition-all active:scale-[0.99] touch-manipulation ${
                        isRejected
                          ? 'border-rose-300 bg-rose-50/50 hover:bg-rose-50 text-rose-800'
                          : 'border-emerald-300 bg-emerald-50/40 hover:bg-emerald-50/70 text-emerald-900'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Camera className="w-4 h-4 text-emerald-600" />
                        <span className="text-xs font-bold text-slate-800">
                          {isRejected ? 'Take Photo or Choose File Again' : 'Take Photo or Choose File'}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-500">
                        PDF, JPG, PNG up to 15MB
                      </span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {/* Customer Comments Box */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-1.5">
            <label className="text-xs font-bold text-slate-800">
              Remarks or Notes (Optional)
            </label>
            <Textarea
              placeholder="e.g. PDF statement password, salary date, or details about the documents..."
              value={customerNotes}
              onChange={(e) => setCustomerNotes(e.target.value)}
              className="text-xs resize-none h-18 rounded-xl border-slate-200 focus:border-emerald-500"
              maxLength={500}
            />
          </div>

          {/* Security & Guidelines Banner */}
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-500 space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-slate-700">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Safe & Confidential</span>
            </div>
            <p className="leading-relaxed">
              Your uploaded files are encrypted using bank-grade 256-bit encryption and are used solely for loan underwriting as per RBI guidelines.
            </p>
          </div>
        </div>

        {/* Sticky Mobile Bottom Submit Bar */}
        <div className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-slate-200 p-3 z-40 max-w-lg mx-auto shadow-lg">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-slate-800">
                {uploadedCount} of {items.length} Ready
              </p>
              <p className="text-[10px] text-slate-500 truncate">
                {uploadedCount === 0 ? 'Upload at least 1 document' : 'Ready to send to Credit Manager'}
              </p>
            </div>

            <Button
              type="button"
              size="lg"
              disabled={submitting || uploadedCount === 0}
              onClick={handleSubmitAll}
              className={`h-11 px-5 text-xs font-bold text-white shrink-0 rounded-xl shadow-md transition-all active:scale-[0.98] ${
                uploadedCount > 0
                  ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                  : 'bg-slate-300 text-slate-500'
              }`}
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                  Submitting…
                </>
              ) : (
                <>
                  Submit Documents
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </>
              )}
            </Button>
          </div>
        </div>

      </div>
    </div>
  );
}
