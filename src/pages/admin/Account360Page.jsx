import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { account360API } from '@/lib/api';
import { invalidateApiGetCache } from '@/lib/api/apiGetCache';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/spinner';
import { customerHistoryPath, shortLoanLabel } from '@/utils/customerIdentity';
import { applicationDetailPath } from '@/utils/applicationRef';
import { formatStatusLabel } from '@/utils/statusUtils';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import {
  isSettlementChecker,
  isSettlementMaker,
  isCollectionPunchMaker,
  canApproveSettlement,
  canApprovePenaltyWaiver,
} from '@/utils/settlementPermissions';
import {
  ChevronLeft,
  FileText,
  Clock,
  Scale,
  MessageSquare,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  XCircle,
  HandCoins,
  Upload,
  X,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import { uploadToS3, UPLOAD_CATEGORIES } from '@/lib/services/cloudinaryUpload';
import CollectionPunchModal from '@/components/admin/collections/CollectionPunchModal';
import CreatePtpForm from '@/components/admin/collections/shared/CreatePtpForm';
import InitiateSettlementForm from '@/components/admin/collections/shared/InitiateSettlementForm';
import AddCollectionRemarkForm from '@/components/admin/collections/shared/AddCollectionRemarkForm';
import { PAYMENT_APPROVALS_REFRESH_EVENT } from '@/components/admin/header/PaymentApprovalsBell';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'ptp', label: 'PTP' },
  { id: 'payments', label: 'Payments' },
  { id: 'settlement', label: 'Settlement' },
  { id: 'waiver', label: 'Penalty waiver' },
  { id: 'collection', label: 'Collection' },
  { id: 'noc', label: 'NOC' },
];

const inr = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return '₹0';
  return `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
};

function formatDay(value) {
  if (!value) return '';
  const raw = String(value).slice(0, 10);
  const [year, month, day] = raw.split('-').map(Number);
  if (!year || !month || !day) return '';
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function fineStepText(steps) {
  if (!Array.isArray(steps) || !steps.length) return '';
  return steps
    .map((step) => `${step.days} day${Number(step.days) === 1 ? '' : 's'} on ${inr(step.balance)}`)
    .join(', then ');
}

function FlatFineBreakdown({ fine }) {
  if (!fine || Number(fine.contractDue) <= 0) return null;
  const paidOn = formatDay(fine.partPaidOn);
  const steps = fineStepText(fine.steps);
  return (
    <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 space-y-1">
      <p>Contract due <span className="font-semibold tabular-nums">{inr(fine.contractDue)}</span></p>
      <p>
        Part paid <span className="font-semibold tabular-nums text-emerald-700">{inr(fine.partPaid)}</span>
        {paidOn ? ` on ${paidOn}` : ''}
      </p>
      <p>Unpaid before fine <span className="font-semibold tabular-nums">{inr(fine.unpaidBeforeFine)}</span></p>
      <p>
        Late charge <span className="font-semibold tabular-nums text-red-600">{inr(fine.lateCharge)}</span>
        {' · '}
        {fine.fineNote || '2% per day on the unpaid balance'}
      </p>
      {steps && <p className="text-slate-500">{steps}</p>}
      <p>Payable today <span className="font-bold tabular-nums text-slate-900">{inr(fine.payable)}</span></p>
    </div>
  );
}

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function ModalShell({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-3" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600">✕</button>
        </div>
        <div className="p-4 space-y-3">{children}</div>
      </div>
    </div>
  );
}

export default function Account360Page() {
  const { accountRef } = useParams();
  const navigate = useNavigate();
  const { admin } = useAdminAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [banner, setBanner] = useState({ type: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  const [showCollectionPunch, setShowCollectionPunch] = useState(false);
  const [showPtp, setShowPtp] = useState(false);
  const [showSettlement, setShowSettlement] = useState(false);
  const [showPenaltyWaiver, setShowPenaltyWaiver] = useState(false);
  const [showRemark, setShowRemark] = useState(false);
  const [settlementAction, setSettlementAction] = useState(null);
  const [settlementPayment, setSettlementPayment] = useState(null);
  const [waiverAction, setWaiverAction] = useState(null);

  const [ptpForm, setPtpForm] = useState({ promiseDate: '', promiseAmount: '', remarks: '' });
  const [settlementForm, setSettlementForm] = useState({ proposedAmount: '', reason: '' });
  const [waiverForm, setWaiverForm] = useState({
    agreedSettlementAmount: '',
    reason: '',
    approvalReference: '',
    approvalProofUrl: '',
  });
  const [waiverProofPreview, setWaiverProofPreview] = useState('');
  const [waiverProofUploading, setWaiverProofUploading] = useState(false);
  const [actionRemarks, setActionRemarks] = useState('');
  const [remarkForm, setRemarkForm] = useState({ remarkType: 'general', remark: '', nextFollowUpDate: '' });
  const [paymentForm, setPaymentForm] = useState({ amountPaid: '', paymentMode: 'cash' });

  const isMaker = useMemo(() => isSettlementMaker(admin), [admin]);
  const isPunchMaker = useMemo(() => isCollectionPunchMaker(admin), [admin]);
  const isChecker = useMemo(() => isSettlementChecker(admin), [admin]);

  const load = useCallback(async () => {
    if (!accountRef) return;
    setLoading(true);
    setError('');
    try {
      const res = await account360API.getAccount360(accountRef);
      if (res.status === 1) {
        setData(res.data);
        if (res.data?.account?.isLeadOnly) {
          setError('This lead does not have a loan account number yet. Open the application workflow instead.');
        }
      } else {
        setError(res.message || 'Account not found');
        setData(null);
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load account');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [accountRef]);

  useEffect(() => {
    load();
  }, [load]);

  const account = data?.account;
  const customer = data?.customer;
  const financials = data?.financials;
  const actions = data?.actions || {};

  const displayTabs = useMemo(() => {
    return TABS.map((tab) => {
      if (tab.id === 'noc' && account?.status === 'settlement_closed') {
        return { ...tab, label: 'Settlement Letter' };
      }
      return tab;
    });
  }, [account?.status]);

  const handlePtp = async () => {
    setSubmitting(true);
    try {
      const res = await account360API.createPtp(accountRef, ptpForm);
      if (res.status === 1) {
        setBanner({ type: 'success', message: 'PTP recorded' });
        setShowPtp(false);
        setPtpForm({ promiseDate: '', promiseAmount: '', remarks: '' });
        await load();
      }
    } catch (err) {
      setBanner({ type: 'error', message: err.response?.data?.message || err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSettlementRequest = async () => {
    setSubmitting(true);
    try {
      const res = await account360API.requestSettlement(accountRef, settlementForm);
      if (res.status === 1) {
        setBanner({ type: 'success', message: 'Settlement request submitted' });
        setShowSettlement(false);
        setSettlementForm({ proposedAmount: '', reason: '' });
        await load();
      }
    } catch (err) {
      setBanner({ type: 'error', message: err.response?.data?.message || err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleWaiverProofSelect = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setWaiverProofUploading(true);
    setBanner({ type: '', message: '' });
    try {
      const localPreview = URL.createObjectURL(file);
      setWaiverProofPreview(localPreview);
      const result = await uploadToS3(file, { category: UPLOAD_CATEGORIES.repayment });
      const url = result?.url || result?.secure_url || result?.publicUrl || '';
      if (!url) throw new Error('Upload failed — no URL returned');
      setWaiverForm((f) => ({ ...f, approvalProofUrl: url }));
    } catch (err) {
      setWaiverProofPreview('');
      setWaiverForm((f) => ({ ...f, approvalProofUrl: '' }));
      setBanner({ type: 'error', message: err.message || 'Approval screenshot upload failed' });
    } finally {
      setWaiverProofUploading(false);
      event.target.value = '';
    }
  };

  const handlePenaltyWaiverRequest = async () => {
    if (!waiverForm.approvalProofUrl) {
      setBanner({ type: 'error', message: 'Approval screenshot is required' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await account360API.requestPenaltyWaiver(accountRef, {
        agreedSettlementAmount: Number(waiverForm.agreedSettlementAmount),
        reason: waiverForm.reason,
        approvalReference: waiverForm.approvalReference || undefined,
        approvalProofUrl: waiverForm.approvalProofUrl,
      });
      if (res.status === 1) {
        setBanner({ type: 'success', message: 'Penalty waiver request submitted' });
        setShowPenaltyWaiver(false);
        setWaiverForm({
          agreedSettlementAmount: '',
          reason: '',
          approvalReference: '',
          approvalProofUrl: '',
        });
        setWaiverProofPreview('');
        window.dispatchEvent(new Event(PAYMENT_APPROVALS_REFRESH_EVENT));
        setActiveTab('waiver');
        await load();
      }
    } catch (err) {
      setBanner({ type: 'error', message: err.response?.data?.message || err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePenaltyWaiverAction = async (action) => {
    if (!waiverAction) return;
    setSubmitting(true);
    try {
      const res = await account360API.actionPenaltyWaiver(accountRef, waiverAction.id, {
        action,
        remarks: actionRemarks || undefined,
      });
      if (res.status === 1) {
        setBanner({ type: 'success', message: `Penalty waiver ${action}` });
        setWaiverAction(null);
        setActionRemarks('');
        window.dispatchEvent(new Event(PAYMENT_APPROVALS_REFRESH_EVENT));
        await load();
      }
    } catch (err) {
      setBanner({ type: 'error', message: err.response?.data?.message || err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSettlementAction = async (action) => {
    if (!settlementAction) return;
    setSubmitting(true);
    try {
      const res = await account360API.actionSettlement(accountRef, settlementAction.id, {
        action,
        remarks: actionRemarks,
      });
      if (res.status === 1) {
        setBanner({ type: 'success', message: `Settlement ${action}` });
        setSettlementAction(null);
        setActionRemarks('');
        await load();
      }
    } catch (err) {
      setBanner({ type: 'error', message: err.response?.data?.message || err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSettlementPayment = async () => {
    if (!settlementPayment) return;
    setSubmitting(true);
    try {
      const res = await account360API.recordSettlementPayment(accountRef, settlementPayment.id, paymentForm);
      if (res.status === 1) {
        setBanner({ type: 'success', message: 'Settlement payment recorded — account closed' });
        setSettlementPayment(null);
        setPaymentForm({ amountPaid: '', paymentMode: 'cash' });
        await load();
      }
    } catch (err) {
      setBanner({ type: 'error', message: err.response?.data?.message || err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemark = async () => {
    setSubmitting(true);
    try {
      await account360API.addRemark(accountRef, {
        remark: remarkForm.remark,
        remarkType: remarkForm.remarkType,
        nextFollowUpDate: remarkForm.nextFollowUpDate || undefined,
      });
      setShowRemark(false);
      setRemarkForm({ remarkType: 'general', remark: '', nextFollowUpDate: '' });
      setBanner({ type: 'success', message: 'Remark added' });
      await load();
    } catch (err) {
      setBanner({ type: 'error', message: err.response?.data?.message || err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleIssueNoc = async () => {
    if (!window.confirm('Generate the NOC now and email it to the customer?')) return;
    setSubmitting(true);
    try {
      const res = await account360API.issueNoc(accountRef);
      if (res.status === 1) {
        setBanner({ type: 'success', message: 'NOC generated and emailed to customer' });
        await load();
      }
    } catch (err) {
      setBanner({ type: 'error', message: err.response?.data?.message || err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReissueNoc = async () => {
    if (
      !window.confirm(
        'Regenerate the NOC using total collections (part payments + EMI/prepay) and email the customer?'
      )
    ) {
      return;
    }
    setSubmitting(true);
    try {
      const res = await account360API.reissueNoc(accountRef);
      if (res.status === 1) {
        const totalPaid = res.data?.totalPaid;
        setBanner({
          type: 'success',
          message:
            totalPaid != null
              ? `NOC regenerated (total repaid ₹${Number(totalPaid).toLocaleString('en-IN')})`
              : 'NOC regenerated and emailed to customer',
        });
        await load();
      }
    } catch (err) {
      setBanner({ type: 'error', message: err.response?.data?.message || err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReissueSettlementLetter = async () => {
    if (
      !window.confirm(
        'Regenerate the settlement letter with correct outstanding (original due), settlement amount collected, waiver, and prior part payments — then email the customer?'
      )
    ) {
      return;
    }
    setSubmitting(true);
    try {
      const res = await account360API.reissueSettlementLetter(accountRef);
      if (res.status === 1) {
        const collected = res.data?.amounts?.totalCollected;
        setBanner({
          type: 'success',
          message: collected != null
            ? `Settlement letter regenerated (settlement collected ₹${Number(collected).toLocaleString('en-IN')})`
            : 'Settlement letter regenerated',
        });
        await load();
      }
    } catch (err) {
      setBanner({ type: 'error', message: err.response?.data?.message || err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePtpStatus = async (ptpId, status) => {
    try {
      await account360API.updatePtpStatus(accountRef, ptpId, { status, remarks: `Marked ${status}` });
      await load();
    } catch (err) {
      setBanner({ type: 'error', message: err.response?.data?.message || err.message });
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" variant="primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <Button type="button" variant="outline" size="icon" className="h-9 w-9" onClick={() => navigate(-1)}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-[17px] font-bold text-slate-900 tracking-tight">Account 360</h1>
            <p className="text-xs text-slate-500">
              {account?.loanAccountNumber || accountRef}
              {customer?.name ? ` · ${customer.name}` : ''}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => { invalidateApiGetCache(); load(); }}>
            <RefreshCw className="w-3.5 h-3.5 mr-1" /> Refresh
          </Button>
          {customer?.customerCode && (
            <Button type="button" variant="outline" size="sm" asChild>
              <Link to={customerHistoryPath(customer.customerCode)}>Customer record</Link>
            </Button>
          )}
          {account?.applicationNumber && (
            <Button type="button" variant="outline" size="sm" asChild>
              <Link to={applicationDetailPath(account.applicationNumber)}>Application</Link>
            </Button>
          )}
        </div>
      </div>

      {error && (
        <Alert variant="destructive" className="bg-red-50 border-red-200">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {banner.message && (
        <Alert className={banner.type === 'error' ? 'bg-red-50 border-red-200' : 'bg-emerald-50 border-emerald-200'}>
          <AlertDescription>{banner.message}</AlertDescription>
        </Alert>
      )}

      {data && !account?.isLeadOnly && (
        <>
          <div className="rounded-lg border border-slate-200 bg-white p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Loan account</p>
              <p className="font-mono text-sm font-bold text-slate-900 mt-1">
                {shortLoanLabel(account.loanAccountNumber) || account.loanAccountNumber}
              </p>
              <p className="text-xs text-slate-500 mt-1">{formatStatusLabel(account.status)}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Outstanding</p>
              <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {inr(financials?.totalOutstanding)}
              </p>
              {['closed', 'closed_without_full_penalty', 'settlement_closed'].includes(account.status) && (
                <p className="text-xs text-slate-500 mt-1">Loan closed · nothing due</p>
              )}
              {account.closurePosture && (
                <p className="text-xs text-slate-500 mt-1">{account.closurePosture}</p>
              )}
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Payable as of today</p>
              <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {inr(financials?.amountPayableAsOfToday ?? financials?.interest?.earlySettlementAmount)}
              </p>
              {Number(financials?.payableLateCharge) > 0 && (
                <p className="text-xs text-red-600 mt-1">
                  Includes {inr(financials.payableLateCharge)} late charge
                </p>
              )}
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Part paid</p>
              <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {inr(financials?.prepaidTotal ?? 0)}
              </p>
            </div>
            <div className="text-sm space-y-1">
              <p><span className="text-slate-500">DPD:</span> {account.dpd || 0} days</p>
              <p><span className="text-slate-500">Bucket:</span> {account.bucket?.name || '—'}</p>
              <p><span className="text-slate-500">Next EMI:</span> {formatDate(financials?.nextEmiDue)}</p>
            </div>
            <div className="text-sm space-y-1">
              <p><span className="text-slate-500">Customer:</span> {customer?.customerCode}</p>
              <p><span className="text-slate-500">PAN:</span> <span className="font-mono">{customer?.pan || '—'}</span></p>
              <p><span className="text-slate-500">City:</span> {customer?.city || '—'}</p>
            </div>
          </div>
          <FlatFineBreakdown fine={financials?.interest?.flatFine} />

          <div className="flex flex-wrap gap-2">
            {account.status === 'disbursed' && (
              <Button size="sm" onClick={() => setShowCollectionPunch(true)}>
                <HandCoins className="w-3.5 h-3.5 mr-1" /> Record collection
              </Button>
            )}
            {actions.canCreatePtp && (
              <Button size="sm" variant="outline" onClick={() => setShowPtp(true)}>
                <Clock className="w-3.5 h-3.5 mr-1" /> Create PTP
              </Button>
            )}
            {actions.canInitiateSettlement && isMaker && (
              <Button size="sm" variant="outline" onClick={() => setShowSettlement(true)}>
                <Scale className="w-3.5 h-3.5 mr-1" /> Initiate settlement
              </Button>
            )}
            {actions.canRequestPenaltyWaiver && isPunchMaker && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const outstanding = Number(financials?.totalOutstanding || 0);
                  const contractDue = Number(
                    financials?.interest?.flatFine?.unpaidBeforeFine ??
                      financials?.settlementDetails?.principalOutstanding ??
                      0
                  );
                  const suggested =
                    contractDue > 0 && outstanding >= contractDue
                      ? String(Math.round(contractDue))
                      : outstanding > 0
                        ? String(Math.round(outstanding))
                        : '';
                  setWaiverForm({
                    agreedSettlementAmount: suggested,
                    reason: '',
                    approvalReference: '',
                    approvalProofUrl: '',
                  });
                  setWaiverProofPreview('');
                  setShowPenaltyWaiver(true);
                }}
              >
                <Scale className="w-3.5 h-3.5 mr-1" /> Closed Without Full Penalty
              </Button>
            )}
            {actions.canRecordPenaltyWaiverPayment && (
              <Button size="sm" onClick={() => setShowCollectionPunch(true)}>
                <HandCoins className="w-3.5 h-3.5 mr-1" /> Record waiver payment
              </Button>
            )}
            {actions.canAddRemark && (
              <Button size="sm" variant="outline" onClick={() => setShowRemark(true)}>
                <MessageSquare className="w-3.5 h-3.5 mr-1" /> Add remark
              </Button>
            )}
          </div>

          <div className="flex gap-1 border-b border-slate-200 overflow-x-auto">
            {displayTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'px-3 py-2 text-xs font-semibold whitespace-nowrap border-b-2 -mb-px',
                  activeTab === tab.id
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            {activeTab === 'overview' && (
              <div className="space-y-4">
                {financials?.summary && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="rounded-lg border border-slate-100 p-3">
                      <p className="text-xs text-slate-500">Loan amount</p>
                      <p className="text-lg font-bold tabular-nums">{inr(financials.summary.loanAmount)}</p>
                    </div>
                    <div className="rounded-lg border border-slate-100 p-3">
                      <p className="text-xs text-slate-500">Total paid</p>
                      <p className="text-lg font-bold text-emerald-600 tabular-nums">{inr(financials.summary.totalPaid)}</p>
                    </div>
                    <div className="rounded-lg border border-slate-100 p-3">
                      <p className="text-xs text-slate-500">Outstanding</p>
                      <p className="text-lg font-bold tabular-nums">{inr(financials.summary.outstanding)}</p>
                    </div>
                  </div>
                )}
                {financials?.disbursement && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                    <div className="space-y-1">
                      <p><span className="text-slate-500">Disbursed:</span> {financials.disbursement.disbursedDate || '—'}</p>
                      <p><span className="text-slate-500">Repayment date:</span> {financials.disbursement.repaymentDate || '—'}</p>
                      <p><span className="text-slate-500">Bank:</span> {financials.disbursement.bank || '—'}</p>
                    </div>
                    <div className="space-y-1">
                      <p><span className="text-slate-500">Net disbursed:</span> {inr(financials.disbursement.netDisbursed)}</p>
                      <p><span className="text-slate-500">Expected repayment:</span> {inr(financials.disbursement.expectedRepayment)}</p>
                    </div>
                  </div>
                )}
                {financials?.soaSnapshot?.transactions?.length > 0 && (
                  <div>
                    <h3 className="text-sm font-bold mb-2">Statement of account</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-left text-slate-500 border-b">
                            <th className="py-2 pr-2">Date</th>
                            <th className="py-2 pr-2">Description</th>
                            <th className="py-2 pr-2 text-right">Debit</th>
                            <th className="py-2 pr-2 text-right">Credit</th>
                            <th className="py-2 text-right">Balance</th>
                          </tr>
                        </thead>
                        <tbody>
                          {financials.soaSnapshot.transactions.map((tx, idx) => (
                            <tr key={idx} className="border-b border-slate-50">
                              <td className="py-1.5 pr-2 font-mono">{tx.date}</td>
                              <td className="py-1.5 pr-2">{tx.description}</td>
                              <td className="py-1.5 pr-2 text-right tabular-nums">{tx.debit ? inr(tx.debit) : '—'}</td>
                              <td className="py-1.5 pr-2 text-right tabular-nums">{tx.credit ? inr(tx.credit) : '—'}</td>
                              <td className="py-1.5 text-right tabular-nums">{inr(tx.balance)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'ptp' && (
              <div className="space-y-2">
                {(data.ptps || []).length === 0 && <p className="text-sm text-slate-500">No PTP records</p>}
                {(data.ptps || []).map((ptp) => (
                  <div key={ptp.id} className="flex flex-wrap items-center justify-between gap-2 border border-slate-100 rounded-lg px-3 py-2 text-sm">
                    <div>
                      <p className="font-semibold">{inr(ptp.promise_amount)} by {formatDate(ptp.promise_date)}</p>
                      <p className="text-xs text-slate-500 capitalize">{ptp.ptp_status} · {ptp.remarks || '—'}</p>
                    </div>
                    {ptp.ptp_status === 'pending' && (
                      <div className="flex gap-1">
                        <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => handlePtpStatus(ptp.id, 'kept')}>Kept</Button>
                        <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => handlePtpStatus(ptp.id, 'broken')}>Broken</Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'payments' && (
              <div className="space-y-2">
                {(data.payments || []).length === 0 && <p className="text-sm text-slate-500">No payments recorded</p>}
                {(data.payments || []).map((p) => (
                  <div key={p.id} className="flex justify-between items-center border border-slate-100 rounded-lg px-3 py-2 text-sm">
                    <div>
                      <p className="font-semibold capitalize">{p.type.replace(/_/g, ' ')} · {inr(p.amount)}</p>
                      <p className="text-xs text-slate-500">{p.description} · {formatDate(p.date)}</p>
                    </div>
                    <span className="text-[11px] uppercase text-slate-400">{p.mode || p.status}</span>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'settlement' && (
              <div className="space-y-3">
                {(data.settlements || []).length === 0 && <p className="text-sm text-slate-500">No settlement requests</p>}
                {(data.settlements || []).map((s) => (
                  <div key={s.id} className="border border-slate-100 rounded-lg px-3 py-2 text-sm space-y-2">
                    <div className="flex flex-wrap justify-between gap-2">
                      <div>
                        <p className="font-semibold">₹{s.proposed_settlement_amount} of ₹{s.original_due_amount}</p>
                        <p className="text-xs text-slate-500 capitalize">{s.status.replace(/_/g, ' ')} · {s.reason_for_settlement || '—'}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        {s.status === 'pending_approval' && canApproveSettlement(admin, s) && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-[11px] text-emerald-700 border-emerald-200"
                              title="Approve"
                              onClick={() => setSettlementAction(s)}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-[11px] text-red-600 border-red-200"
                              title="Reject"
                              onClick={() => {
                                setSettlementAction(s);
                                setActionRemarks('Rejected');
                              }}
                            >
                              <XCircle className="w-3.5 h-3.5 mr-1" /> Reject
                            </Button>
                          </>
                        )}
                        {s.status === 'pending_approval' && !canApproveSettlement(admin, s) && (
                          <span className="text-[11px] text-slate-400">
                            {Number(s.requested_by_admin) === Number(admin?.id)
                              ? 'Awaiting another checker'
                              : isChecker
                                ? '—'
                                : 'Checker only (Super Admin / Ops Manager)'}
                          </span>
                        )}
                        {s.status === 'approved' && (
                          <Button size="sm" className="h-7 text-[11px]" onClick={() => {
                            setSettlementPayment(s);
                            setPaymentForm({ amountPaid: String(s.proposed_settlement_amount), paymentMode: 'cash' });
                          }}>
                            Record payment
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {account?.status === 'settlement_closed' && (
                  <div className="rounded-lg border border-slate-100 p-3 space-y-2">
                    <p className="text-xs text-slate-600">
                      Loan is settlement-closed. Regenerate the letter if amounts look wrong (original due should be the settlement outstanding, not part payments added again).
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {data.noc?.settlementLetterUrl && (
                        <Button size="sm" variant="outline" asChild>
                          <a href={data.noc.settlementLetterUrl} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="w-3.5 h-3.5 mr-1" /> Download letter
                          </a>
                        </Button>
                      )}
                      <Button
                        size="sm"
                        disabled={submitting}
                        onClick={handleReissueSettlementLetter}
                      >
                        <RefreshCw className="w-3.5 h-3.5 mr-1" />
                        {submitting ? 'Regenerating…' : 'Regenerate settlement letter'}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'waiver' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-bold mb-2">Loan Settlement &amp; Waiver Details</h3>
                  {data.penaltyWaiver ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm rounded-lg border border-slate-100 p-3">
                      <p><span className="text-slate-500">Original outstanding:</span> {inr(data.penaltyWaiver.originalOutstanding)}</p>
                      <p><span className="text-slate-500">Settlement amount approved:</span> {inr(data.penaltyWaiver.settlementAmountApproved)}</p>
                      <p><span className="text-slate-500">Total amount received:</span> {inr(data.penaltyWaiver.totalAmountReceived)}</p>
                      <p><span className="text-slate-500">Penalty amount waived:</span> {inr(data.penaltyWaiver.penaltyAmountWaived)}</p>
                      <p><span className="text-slate-500">Remaining agreed:</span> {inr(data.penaltyWaiver.remainingOutstanding)}</p>
                      <p><span className="text-slate-500">Waiver approval status:</span> <span className="capitalize">{String(data.penaltyWaiver.status || '').replace(/_/g, ' ')}</span></p>
                      <p><span className="text-slate-500">Approved by:</span> {data.penaltyWaiver.approvedBy || '—'}</p>
                      <p><span className="text-slate-500">Closure date:</span> {formatDate(data.penaltyWaiver.closedAt)}</p>
                      <p><span className="text-slate-500">NOC status:</span> <span className="capitalize">{data.noc?.status || 'none'}</span></p>
                      <p><span className="text-slate-500">Approval reference:</span> {data.penaltyWaiver.approvalReference || '—'}</p>
                      {data.penaltyWaiver.approvalProofUrl && (
                        <div className="sm:col-span-2 space-y-2">
                          <p className="text-slate-500">Approval screenshot</p>
                          {/\.(png|jpe?g|gif|webp)(\?|$)/i.test(data.penaltyWaiver.approvalProofUrl) ? (
                            <a
                              href={data.penaltyWaiver.approvalProofUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block"
                            >
                              <img
                                src={data.penaltyWaiver.approvalProofUrl}
                                alt="Approval proof"
                                className="max-h-40 rounded border border-slate-200 object-contain"
                              />
                            </a>
                          ) : (
                            <Button size="sm" variant="outline" asChild>
                              <a href={data.penaltyWaiver.approvalProofUrl} target="_blank" rel="noopener noreferrer">
                                <ExternalLink className="w-3.5 h-3.5 mr-1" /> View approval proof
                              </a>
                            </Button>
                          )}
                        </div>
                      )}
                      {data.noc?.downloadUrl && (
                        <div className="sm:col-span-2">
                          <Button size="sm" asChild>
                            <a href={data.noc.downloadUrl} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="w-3.5 h-3.5 mr-1" /> Download NOC
                            </a>
                          </Button>
                        </div>
                      )}
                      {String(data.penaltyWaiver.status || '') === 'pending_approval' && (
                        <div className="sm:col-span-2 space-y-2">
                          {(() => {
                            const pending = (data.penaltyWaivers || []).find(
                              (row) => row.status === 'pending_approval'
                            );
                            if (!pending) return null;
                            if (canApprovePenaltyWaiver(admin, pending)) {
                              return (
                                <div className="flex flex-wrap gap-2">
                                  <Button
                                    size="sm"
                                    className="h-8 bg-emerald-600 text-white hover:bg-emerald-700"
                                    onClick={() => {
                                      setWaiverAction(pending);
                                      setActionRemarks('');
                                    }}
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Approve waiver
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-8 border-rose-200 text-rose-700 hover:bg-rose-50"
                                    onClick={() => {
                                      setWaiverAction(pending);
                                      setActionRemarks('Rejected');
                                    }}
                                  >
                                    <XCircle className="w-3.5 h-3.5 mr-1" /> Reject
                                  </Button>
                                </div>
                              );
                            }
                            if (Number(pending.requested_by_admin) === Number(admin?.id)) {
                              return (
                                <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                                  Awaiting another checker — you cannot approve your own request. Use the header bell after a different Ops Manager / Super Admin signs in.
                                </p>
                              );
                            }
                            if (actions.canApprovePenaltyWaiver) {
                              return (
                                <p className="text-xs text-slate-500">
                                  Waiver is pending approval. Open with an Ops Manager / Super Admin account to approve.
                                </p>
                              );
                            }
                            return null;
                          })()}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500">No penalty waiver recorded for this account.</p>
                  )}
                </div>
                <div className="space-y-2">
                  <h3 className="text-sm font-bold">Waiver requests</h3>
                  {(data.penaltyWaivers || []).length === 0 && (
                    <p className="text-sm text-slate-500">No penalty waiver requests</p>
                  )}
                  {(data.penaltyWaivers || []).map((w) => (
                    <div key={w.id} className="border border-slate-100 rounded-lg px-3 py-2 text-sm space-y-2">
                      <div className="flex flex-wrap justify-between gap-2">
                        <div>
                          <p className="font-semibold">
                            Agreed {inr(w.agreed_settlement_amount)} · Waive {inr(w.waiver_amount)}
                          </p>
                          <p className="text-xs text-slate-500 capitalize">
                            {String(w.status || '').replace(/_/g, ' ')} · {w.reason || '—'}
                          </p>
                          <p className="text-xs text-slate-400">
                            Requested by {w.requested_by_name || '—'}
                            {w.approved_by_name ? ` · Approved by ${w.approved_by_name}` : ''}
                          </p>
                          {w.approval_proof_url && (
                            <a
                              href={w.approval_proof_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-blue-600 underline"
                            >
                              View approval screenshot
                            </a>
                          )}
                          {w.status === 'pending_approval' &&
                            Number(w.requested_by_admin) === Number(admin?.id) &&
                            !canApprovePenaltyWaiver(admin, w) && (
                              <p className="mt-1 text-[11px] font-medium text-amber-700">
                                Awaiting another checker — you cannot approve your own request.
                              </p>
                            )}
                        </div>
                        <div className="flex gap-1">
                          {w.status === 'pending_approval' && canApprovePenaltyWaiver(admin, w) && (
                              <>
                                <Button
                                  size="sm"
                                  className="h-7 bg-emerald-600 px-2.5 text-[11px] text-white hover:bg-emerald-700"
                                  title="Approve"
                                  onClick={() => {
                                    setWaiverAction(w);
                                    setActionRemarks('');
                                  }}
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 border-rose-200 px-2.5 text-[11px] text-rose-700 hover:bg-rose-50"
                                  title="Reject"
                                  onClick={() => {
                                    setWaiverAction(w);
                                    setActionRemarks('Rejected');
                                  }}
                                >
                                  <XCircle className="w-3.5 h-3.5 mr-1" /> Reject
                                </Button>
                              </>
                            )}
                          {w.status === 'approved' && (
                            <Button
                              size="sm"
                              className="h-7 text-[11px]"
                              onClick={() => setShowCollectionPunch(true)}
                            >
                              Record payment
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'collection' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-bold mb-2">Remarks</h3>
                  {(data.collectionRemarks || []).length === 0 && <p className="text-sm text-slate-500">No remarks</p>}
                  {(data.collectionRemarks || []).map((r) => (
                    <div key={r.id} className="text-sm border-b border-slate-100 py-2">
                      <p className="font-medium capitalize">{r.remark_type?.replace(/_/g, ' ')}</p>
                      <p className="text-slate-700">{r.remarks}</p>
                      <p className="text-[11px] text-slate-400">{r.admin_name} · {formatDate(r.created_at)}</p>
                    </div>
                  ))}
                </div>
                <div>
                  <h3 className="text-sm font-bold mb-2">Call logs</h3>
                  {(data.callLogs || []).length === 0 && <p className="text-sm text-slate-500">No calls logged</p>}
                  {(data.callLogs || []).map((log) => (
                    <div key={log.id} className="text-sm border-b border-slate-100 py-2">
                      <p className="font-semibold capitalize">{String(log.call_status || '').replace(/_/g, ' ')}</p>
                      <p className="text-[11px] text-slate-500">{log.admin_name} · {formatDate(log.created_at)}</p>
                      {log.remarks && <p className="text-slate-700 text-[12px]">{log.remarks}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'noc' && (
              <div className="space-y-3 text-sm">
                {account?.status === 'settlement_closed' ? (
                  <div className="rounded-lg border border-slate-100 p-4">
                    <p className="text-[11px] uppercase text-slate-400 font-semibold">Settlement letter status</p>
                    <p className="text-lg font-bold capitalize mt-1 text-slate-900">
                      {data.noc?.settlementLetterUrl ? 'Issued' : 'Pending'}
                    </p>
                    <p className="text-xs text-slate-600 mt-2">
                      This loan was closed under an agreed settlement. In standard lending practice, an NOC (No Objection / No Dues Certificate) is not issued for settled accounts. The official Settlement Letter is provided below.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {data.noc?.settlementLetterUrl ? (
                        <Button size="sm" asChild>
                          <a href={data.noc.settlementLetterUrl} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="w-3.5 h-3.5 mr-1" /> Download settlement letter
                          </a>
                        </Button>
                      ) : (
                        <p className="text-xs text-slate-400 w-full">Settlement letter will be available shortly.</p>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={submitting}
                        onClick={handleReissueSettlementLetter}
                      >
                        <RefreshCw className="w-3.5 h-3.5 mr-1" />
                        {submitting ? 'Regenerating…' : 'Regenerate letter'}
                      </Button>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-2">
                      Original amount due = settlement outstanding. Settlement amount collected = receipt. Prior part payments are listed separately (not added into original due).
                    </p>
                  </div>
                ) : (
                  <div className="rounded-lg border border-slate-100 p-4">
                    <p className="text-[11px] uppercase text-slate-400 font-semibold">NOC status</p>
                    <p className="text-lg font-bold capitalize mt-1">{data.noc?.status || 'none'}</p>
                    {data.noc?.status === 'scheduled' && (
                      <p className="text-slate-600 mt-2">
                        NOC will be issued on {formatDate(data.noc.eligibleAt)} (3 days after closure).
                      </p>
                    )}
                    {data.noc?.issuedAt && (
                      <p className="text-slate-600 mt-1">Issued on {formatDate(data.noc.issuedAt)}</p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {data.noc?.downloadUrl ? (
                        <Button size="sm" asChild>
                          <a href={data.noc.downloadUrl} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="w-3.5 h-3.5 mr-1" /> Download NOC
                          </a>
                        </Button>
                      ) : null}
                      {['closed', 'closed_without_full_penalty'].includes(account?.status) &&
                      data.noc?.status === 'issued' ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={submitting}
                          onClick={handleReissueNoc}
                        >
                          <RefreshCw className="w-3.5 h-3.5 mr-1" />
                          {submitting ? 'Regenerating…' : 'Regenerate NOC'}
                        </Button>
                      ) : null}
                      {['closed', 'closed_without_full_penalty'].includes(account?.status) &&
                      data.noc?.status !== 'issued' ? (
                        <Button size="sm" disabled={submitting} onClick={handleIssueNoc}>
                          <FileText className="w-3.5 h-3.5 mr-1" />
                          {submitting ? 'Generating…' : 'Generate NOC now'}
                        </Button>
                      ) : null}
                    </div>
                    {['closed', 'closed_without_full_penalty'].includes(account?.status) &&
                    data.noc?.status === 'issued' ? (
                      <p className="text-[11px] text-slate-500 mt-2">
                        Regenerate uses total collections (part payments + EMI/prepay) so the PDF matches Account 360.
                      </p>
                    ) : null}
                    {['closed', 'closed_without_full_penalty'].includes(account?.status) &&
                      data.noc?.status === 'scheduled' && (
                      <p className="text-xs text-amber-700 mt-2 flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5" /> NOC is scheduled and will be sent to the customer after the cooling period. If the customer needs it urgently, you can generate it now.
                      </p>
                    )}
                    {!['closed', 'closed_without_full_penalty'].includes(account?.status) && (
                      <p className="text-xs text-slate-500 mt-2">
                        NOC is only issued once the loan is fully repaid and closed.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}

      <CollectionPunchModal
        open={showCollectionPunch}
        onOpenChange={setShowCollectionPunch}
        loanApplicationId={account?.applicationId}
        onSubmitted={() => {
          setBanner({ type: 'success', message: 'Collection submitted for approval' });
          load();
        }}
      />

      {showPtp && (
        <ModalShell title="Create PTP" onClose={() => setShowPtp(false)}>
          <CreatePtpForm
            form={ptpForm}
            setForm={setPtpForm}
            onSubmit={handlePtp}
            submitting={submitting}
            onCancel={() => setShowPtp(false)}
          />
        </ModalShell>
      )}

      {showSettlement && (
        <ModalShell title="Initiate settlement" onClose={() => setShowSettlement(false)}>
          <InitiateSettlementForm
            form={settlementForm}
            setForm={setSettlementForm}
            onSubmit={handleSettlementRequest}
            submitting={submitting}
            onCancel={() => setShowSettlement(false)}
            outstandingLabel={inr(
              financials?.totalOutstanding ?? financials?.settlementDetails?.totalOutstanding
            )}
          />
        </ModalShell>
      )}

      {showPenaltyWaiver && (
        <ModalShell
          title="Closed Without Full Penalty"
          onClose={() => {
            setShowPenaltyWaiver(false);
            setWaiverProofPreview('');
          }}
        >
          <p className="text-xs text-slate-500">
            Agreed amount must be at least the unpaid contract due. Only late charge can be waived.
          </p>
          <p className="text-xs text-slate-600">
            Outstanding {inr(financials?.totalOutstanding)} · Late charge{' '}
            {inr(financials?.payableLateCharge || financials?.interest?.flatFine?.lateCharge || 0)}
          </p>
          <Input
            type="number"
            placeholder="Customer agreed settlement amount"
            value={waiverForm.agreedSettlementAmount}
            onChange={(e) =>
              setWaiverForm((f) => ({ ...f, agreedSettlementAmount: e.target.value }))
            }
          />
          <Input
            placeholder="Waiver reason"
            value={waiverForm.reason}
            onChange={(e) => setWaiverForm((f) => ({ ...f, reason: e.target.value }))}
          />
          <Input
            placeholder="Approval reference / remarks (optional)"
            value={waiverForm.approvalReference}
            onChange={(e) => setWaiverForm((f) => ({ ...f, approvalReference: e.target.value }))}
          />
          <div className="space-y-1.5">
            <Label className="text-[11px] text-slate-500">Approval screenshot</Label>
            <p className="text-[10px] text-slate-500 leading-snug">
              Upload WhatsApp (or other) management approval proof. Required before submit.
            </p>
            {(waiverProofPreview || waiverForm.approvalProofUrl) ? (
              <div className="relative rounded-md border border-slate-200 overflow-hidden bg-slate-50">
                <img
                  src={waiverProofPreview || waiverForm.approvalProofUrl}
                  alt="Approval proof"
                  className="max-h-36 w-full object-contain"
                />
                <button
                  type="button"
                  className="absolute top-1 right-1 rounded-full bg-white/90 p-1 shadow border border-slate-200"
                  onClick={() => {
                    setWaiverProofPreview('');
                    setWaiverForm((f) => ({ ...f, approvalProofUrl: '' }));
                  }}
                >
                  <X className="w-3.5 h-3.5 text-slate-600" />
                </button>
              </div>
            ) : (
              <label className="flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-600 hover:bg-slate-100">
                {waiverProofUploading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Uploading…
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" /> Upload screenshot
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={waiverProofUploading}
                  onChange={handleWaiverProofSelect}
                />
              </label>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              className="flex-1"
              disabled={
                submitting ||
                waiverProofUploading ||
                !waiverForm.agreedSettlementAmount ||
                !waiverForm.reason ||
                !waiverForm.approvalProofUrl
              }
              onClick={handlePenaltyWaiverRequest}
            >
              Submit for approval
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => {
                setShowPenaltyWaiver(false);
                setWaiverProofPreview('');
              }}
            >
              Cancel
            </Button>
          </div>
        </ModalShell>
      )}

      {showRemark && (
        <ModalShell title="Add collection remark" onClose={() => setShowRemark(false)}>
          <AddCollectionRemarkForm
            form={remarkForm}
            setForm={setRemarkForm}
            onSubmit={handleRemark}
            submitting={submitting}
            onCancel={() => setShowRemark(false)}
          />
        </ModalShell>
      )}

      {settlementAction && (
        <ModalShell title="Settlement action" onClose={() => setSettlementAction(null)}>
          <Input placeholder="Remarks" value={actionRemarks} onChange={(e) => setActionRemarks(e.target.value)} />
          <div className="flex gap-2">
            <Button className="flex-1" disabled={submitting} onClick={() => handleSettlementAction('approved')}>Approve</Button>
            <Button variant="outline" className="flex-1" disabled={submitting} onClick={() => handleSettlementAction('rejected')}>Reject</Button>
          </div>
        </ModalShell>
      )}

      {waiverAction && (
        <ModalShell title="Penalty waiver action" onClose={() => setWaiverAction(null)}>
          <Input
            placeholder="Remarks"
            value={actionRemarks}
            onChange={(e) => setActionRemarks(e.target.value)}
          />
          <div className="flex gap-2">
            <Button
              className="flex-1"
              disabled={submitting}
              onClick={() => handlePenaltyWaiverAction('approved')}
            >
              Approve
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              disabled={submitting}
              onClick={() => handlePenaltyWaiverAction('rejected')}
            >
              Reject
            </Button>
          </div>
        </ModalShell>
      )}

      {settlementPayment && (
        <ModalShell title="Record settlement payment" onClose={() => setSettlementPayment(null)}>
          <Input type="number" placeholder="Amount paid" value={paymentForm.amountPaid} onChange={(e) => setPaymentForm((f) => ({ ...f, amountPaid: e.target.value }))} />
          <Input placeholder="Payment mode" value={paymentForm.paymentMode} onChange={(e) => setPaymentForm((f) => ({ ...f, paymentMode: e.target.value }))} />
          <Button onClick={handleSettlementPayment} disabled={submitting} className="w-full">Record & close account</Button>
        </ModalShell>
      )}
    </div>
  );
}
