import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import {
  FileText,
  Link as LinkIcon,
  Copy,
  Check,
  Clock,
  Plus,
  Trash2,
  ExternalLink,
  ShieldCheck,
  Loader2,
  Share2,
} from 'lucide-react';
import { adminAPI } from '@/lib/api';
import { toast } from '@/lib/toast';

const DEFAULT_DOC_TYPES = [
  {
    type: 'pan_card',
    title: 'PAN Card',
    hint: 'Clear photo or PDF',
  },
  {
    type: 'aadhaar_card',
    title: 'Aadhaar Card',
    hint: 'Front & back sides',
  },
  {
    type: 'bank_statement',
    title: 'Bank Statement',
    hint: 'Latest 3-6 months',
  },
  {
    type: 'salary_slip',
    title: 'Salary Slips',
    hint: 'Latest 3 months',
  },
  {
    type: 'address_proof',
    title: 'Address Proof',
    hint: 'Bill, rent, voter ID',
  },
  {
    type: 'utility_bill',
    title: 'Utility Bill',
    hint: 'Electricity or gas bill',
  },
  {
    type: 'rent_agreement',
    title: 'Rent Agreement',
    hint: 'Registered agreement',
  },
  {
    type: 'employment_id',
    title: 'Employee ID',
    hint: 'Work ID / Offer letter',
  },
  {
    type: 'cheque_leaf',
    title: 'Cheque / Passbook',
    hint: 'Name, IFSC & account',
  },
];

export default function RequestDocumentsModal({
  open,
  onClose,
  applicationId,
  customerMobile = '',
  customerName = '',
  leadId = '',
  onRequestCreated,
}) {
  const [selectedTypes, setSelectedTypes] = useState([
    'pan_card',
    'aadhaar_card',
    'bank_statement',
    'salary_slip',
  ]);
  const [customDocs, setCustomDocs] = useState([]);
  const [customerNotes, setCustomerNotes] = useState('');
  const [expiresInHours, setExpiresInHours] = useState('72');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);

  useEffect(() => {
    if (open) {
      setSelectedTypes(['pan_card', 'aadhaar_card', 'bank_statement', 'salary_slip']);
      setCustomDocs([]);
      setCustomerNotes('');
      setExpiresInHours('72');
      setResult(null);
      setCopiedLink(false);
      setCopiedMsg(false);
    }
  }, [open]);

  const toggleDocType = (type) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const handleAddCustomDoc = () => {
    if (customDocs.length >= 4) {
      toast.error('Maximum 4 custom documents allowed at once');
      return;
    }
    setCustomDocs((prev) => [
      ...prev,
      { title: '', description: '', is_required: true },
    ]);
  };

  const handleUpdateCustomDoc = (index, field, value) => {
    setCustomDocs((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleRemoveCustomDoc = (index) => {
    setCustomDocs((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCreateRequest = async () => {
    const validCustom = customDocs
      .map((d) => ({ ...d, title: d.title.trim() }))
      .filter((d) => d.title.length > 0);

    if (selectedTypes.length === 0 && validCustom.length === 0) {
      toast.error('Please select at least one document to request');
      return;
    }

    try {
      setLoading(true);
      const res = await adminAPI.createDocumentRequest(applicationId, {
        documentTypes: selectedTypes,
        customDocuments: validCustom,
        customerNotes,
        expiresInHours: parseInt(expiresInHours, 10) || 72,
      });

      const data = res?.data || res;
      setResult(data);
      toast.success('Document upload link generated successfully!');
      if (onRequestCreated) onRequestCreated(data);
    } catch (err) {
      console.error('[RequestDocumentsModal] Error:', err);
      toast.error(err?.message || 'Failed to generate document request');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = () => {
    if (!result?.uploadUrl) return;
    navigator.clipboard.writeText(result.uploadUrl);
    setCopiedLink(true);
    toast.success('Upload link copied to clipboard!');
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleCopyMessage = () => {
    if (!result?.messageText) return;
    navigator.clipboard.writeText(result.messageText);
    setCopiedMsg(true);
    toast.success('Customer message copied to clipboard!');
    setTimeout(() => setCopiedMsg(false), 2500);
  };

  return (
    <Dialog open={open} onOpenChange={(val) => !loading && !val && onClose()}>
      <DialogContent className="sm:max-w-4xl w-[95vw] p-0 gap-0 border-slate-200 overflow-hidden shadow-2xl rounded-2xl">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-white tracking-tight">
                Request Customer Documents
              </DialogTitle>
              <p className="text-xs text-slate-400 mt-0.5">
                Generate a secure, single-use upload link for{' '}
                <strong className="text-slate-200">{customerName || 'Customer'}</strong>
                {leadId ? ` (${leadId})` : ''}
              </p>
            </div>
          </div>
          <Badge variant="outline" className="text-slate-300 border-slate-700 bg-slate-800 text-[11px] px-2.5 py-0.5">
            Single-Use Link
          </Badge>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {!result ? (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Left Column: Documents Selector (7 Cols) */}
              <div className="md:col-span-7 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Required Documents ({selectedTypes.length} selected)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="text-[11px] font-semibold text-emerald-600 hover:text-emerald-700"
                      onClick={() => setSelectedTypes(DEFAULT_DOC_TYPES.map((d) => d.type))}
                    >
                      Select All
                    </button>
                    <span className="text-slate-300">•</span>
                    <button
                      type="button"
                      className="text-[11px] font-medium text-slate-400 hover:text-slate-600"
                      onClick={() => setSelectedTypes([])}
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {/* Compact 3-Column Grid */}
                <div className="grid grid-cols-3 gap-2">
                  {DEFAULT_DOC_TYPES.map((doc) => {
                    const isSelected = selectedTypes.includes(doc.type);
                    return (
                      <div
                        key={doc.type}
                        onClick={() => toggleDocType(doc.type)}
                        className={`p-2.5 rounded-lg border transition-all cursor-pointer flex flex-col justify-between select-none ${
                          isSelected
                            ? 'border-emerald-500 bg-emerald-50/60 shadow-xs'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1.5">
                          <span
                            className={`text-xs font-semibold leading-snug line-clamp-1 ${
                              isSelected ? 'text-emerald-900' : 'text-slate-800'
                            }`}
                          >
                            {doc.title}
                          </span>
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleDocType(doc.type)}
                            className="h-3.5 w-3.5 data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600 mt-0.5 shrink-0"
                          />
                        </div>
                        <span className="text-[10px] text-slate-400 truncate mt-1">
                          {doc.hint}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Custom Documents Section */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">
                      Add Custom / Other Document
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAddCustomDoc}
                      className="h-6 text-[11px] px-2 text-slate-600 hover:text-slate-900 border-dashed"
                    >
                      <Plus className="w-3 h-3 mr-1" />
                      Add Document
                    </Button>
                  </div>

                  {customDocs.length > 0 && (
                    <div className="space-y-1.5">
                      {customDocs.map((doc, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <Input
                            placeholder="e.g. Form 16, Appointment Letter, Electricity Bill"
                            value={doc.title}
                            onChange={(e) => handleUpdateCustomDoc(idx, 'title', e.target.value)}
                            className="h-8 text-xs flex-1"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveCustomDoc(idx)}
                            className="h-8 w-8 p-0 text-rose-500 hover:bg-rose-50 shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Instructions & Expiration (5 Cols) */}
              <div className="md:col-span-5 space-y-4 border-t md:border-t-0 md:border-l border-slate-200 md:pl-6">
                {/* Instructions */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Instructions for Customer (Optional)
                  </label>
                  <Textarea
                    placeholder="e.g. Kindly upload the bank statement for account ending in 4102 showing salary credits from March to August."
                    value={customerNotes}
                    onChange={(e) => setCustomerNotes(e.target.value)}
                    className="text-xs resize-none h-28 leading-relaxed"
                    maxLength={500}
                  />
                  <p className="text-[10px] text-slate-400 text-right">
                    {customerNotes.length}/500
                  </p>
                </div>

                {/* Link Expiration */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                    Link Expiration
                  </label>
                  <select
                    value={expiresInHours}
                    onChange={(e) => setExpiresInHours(e.target.value)}
                    className="w-full text-xs h-9 rounded-md border border-slate-200 bg-white px-3 text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  >
                    <option value="24">24 Hours (1 Day)</option>
                    <option value="48">48 Hours (2 Days)</option>
                    <option value="72">72 Hours (3 Days) — Standard</option>
                    <option value="168">7 Days (1 Week)</option>
                    <option value="720">30 Days</option>
                  </select>
                </div>

                {/* Security Badge */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-600 text-[11px] leading-relaxed flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    Upload link is 256-bit encrypted and restricted to this customer. Uploaded files are securely stored in private cloud storage.
                  </span>
                </div>
              </div>
            </div>
          ) : (
            /* Result Screen */
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <Check className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-emerald-900">Upload Link Ready</h4>
                    <p className="text-xs text-emerald-700 mt-0.5">
                      {result.items?.length || 0} document(s) requested for {result.customerName || customerName}.
                    </p>
                  </div>
                </div>
                {result.uploadUrl && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => window.open(result.uploadUrl, '_blank')}
                    className="h-8 text-xs font-semibold bg-white border-emerald-300 text-emerald-800 hover:bg-emerald-100"
                  >
                    <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                    Preview Portal
                  </Button>
                )}
              </div>

              {/* Upload Link Box */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <LinkIcon className="w-3.5 h-3.5 text-slate-500" />
                  Customer Upload Link
                </label>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={result.uploadUrl}
                    className="h-9 text-xs bg-slate-50 font-mono text-slate-700 select-all"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCopyLink}
                    className="h-9 text-xs font-semibold px-3 shrink-0 border-slate-300 hover:bg-slate-50"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 mr-1" />
                        Copy Link
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Formatted Customer Message */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Prepared Message
                  </label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleCopyMessage}
                    className="h-6 text-[11px] text-slate-600 hover:text-slate-900 px-2 font-medium"
                  >
                    {copiedMsg ? (
                      <>
                        <Check className="w-3 h-3 mr-1 text-emerald-600" />
                        Copied Message
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 mr-1" />
                        Copy Message
                      </>
                    )}
                  </Button>
                </div>
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-xs font-mono whitespace-pre-wrap text-slate-700 max-h-36 overflow-y-auto leading-relaxed">
                  {result.messageText}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <DialogFooter className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between sm:justify-between">
          {!result ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClose}
                disabled={loading}
                className="text-xs h-9 px-4"
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleCreateRequest}
                disabled={loading || (selectedTypes.length === 0 && customDocs.length === 0)}
                className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold h-9 px-5 shadow-sm"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    Generating Link…
                  </>
                ) : (
                  <>
                    <LinkIcon className="w-3.5 h-3.5 mr-1.5" />
                    Generate Upload Link
                  </>
                )}
              </Button>
            </>
          ) : (
            <div className="w-full flex items-center justify-between">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setResult(null)}
                className="text-xs h-9"
              >
                Request Other Documents
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={onClose}
                className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold h-9 px-5"
              >
                Done
              </Button>
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
