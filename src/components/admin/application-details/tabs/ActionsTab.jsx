import { useState, useEffect, useRef } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  XCircle,
  ShieldCheck,
  ShieldBan,
  RefreshCw,
  Mail,
  Save,
  AlertTriangle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useApplicationContext } from '@/components/admin/application-details/context/ApplicationContext';
import { cn } from '@/lib/utils';
import { adminAPI } from '@/lib/api';
import { offerAPI } from '@/lib/api/offer';
import {
  computeStaffVerificationGates,
  getRecommendBlockers,
  isBreRejectVerdict,
  isBrePreApproveVerdict,
} from '@/lib/utils/staffVerificationGates';
import RejectApplicationDialog from '../RejectApplicationDialog';
import { formatInr } from '../camFieldCatalog';
import { getCamLoanDefaults } from '@/config/camLoanDefaults';

const STATUS_OPTION_HELP = {
  under_review: 'Mark case for manual review while verification is completed.',
  pending_pd: 'Personal discussion / telephonic verification is pending.',
  recommended: 'Recommend to underwriter with recommended loan amount (all checks must be passed).',
  offer_sent: 'Confirm CAM terms and send the offer. Customer receives SMS/email to accept; then video & e-sign.',
  approved: 'Internal sanction. Issue LAN on CAM, then proceed to send offer.',
  rejected: 'Close application and notify customer with a valid rejection reason.',
};

function finiteNumber(value) {
  if (value == null || value === '') return null;
  const n = Number(String(value).replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
}

export default function ActionsTab() {
  const {
    loanApp,
    applicationId,
    admin,
    statusUpdate,
    setStatusUpdate,
    handleStatusUpdate,
    updating,
    isReadOnly,
    setActiveTab,
    latestBreEvaluation,
    userData,
    error,
    message,
    fetchApplication,
    onUpdate,
    kyc_details,
    data,
    creditDecisionResult,
  } = useApplicationContext();

  const roleCode = String(admin?.role_code || admin?.role || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

  const canManagePayoutCases = [
    'super_admin',
    'org_admin',
    'admin',
    'underwriter',
    'approver',
  ].includes(roleCode);

  const gates = computeStaffVerificationGates({
    userData,
    kycDetails: kyc_details,
    bankDetails: data?.bankDetails || data?.bank_details || userData?.bankDetails,
    selfie: data?.selfie,
    breEvaluation: latestBreEvaluation,
    latestCreditRun: creditDecisionResult,
    panVerification: data?.pan_verification,
    employment: data?.employment,
    loanApp,
  });

  const pendingGates = getRecommendBlockers(gates);
  const allPrerequisitesMet = gates.complete;
  const needsGatesForStatus = ['recommended', 'approved', 'offer_sent'].includes(statusUpdate.status);
  const breBlocksRecommend = isBreRejectVerdict(creditDecisionResult);
  const breSuggestsRecommend = isBrePreApproveVerdict(creditDecisionResult);
  const appStatus = String(loanApp?.application_status || '').toLowerCase();
  const isDraft = appStatus === 'draft';

  const [revisionInfo, setRevisionInfo] = useState(null);
  const pendingRevision = revisionInfo?.pending || null;
  const awaitingRevision =
    appStatus === 'offer_sent' &&
    (!!pendingRevision ||
      loanApp?.internal_status === 'offer_revision_requested' ||
      loanApp?.customer_status === 'offer_revision_requested');

  const alreadySanctioned =
    [
      'approved',
      'offer_sent',
      'offer_accepted',
      'video_declaration_pending',
      'video_declaration_submitted',
      'video_declaration_rejected',
      'offer_rejected',
    ].includes(appStatus) || awaitingRevision;

  useEffect(() => {
    if (appStatus !== 'offer_sent' || !loanApp?.id) {
      setRevisionInfo(null);
      return undefined;
    }
    let cancelled = false;
    offerAPI
      .getRevisionRequests(loanApp.id)
      .then((res) => {
        if (!cancelled && res?.status === 1) setRevisionInfo(res.data || null);
      })
      .catch(() => {
        if (!cancelled) setRevisionInfo(null);
      });
    return () => {
      cancelled = true;
    };
  }, [appStatus, loanApp?.id, loanApp?.internal_status]);

  const hidePositiveOutcomes = (breBlocksRecommend && !alreadySanctioned) || isDraft;
  const skipGatesForSanctionedOffer = alreadySanctioned && statusUpdate.status === 'offer_sent';
  const gatesBlockSave = needsGatesForStatus && !allPrerequisitesMet && !skipGatesForSanctionedOffer;

  const positiveAmountOrEmpty = (...candidates) => {
    for (const c of candidates) {
      if (c == null || c === '') continue;
      const n = Number(String(c).replace(/,/g, ''));
      if (Number.isFinite(n) && n > 0) return n;
    }
    return null;
  };

  // Default status to recommended when BRE says PRE_APPROVED / APPROVED
  useEffect(() => {
    if (isReadOnly || !breSuggestsRecommend || isDraft) return;
    if (statusUpdate.status) return;
    if (!gates.complete) return;
    if (alreadySanctioned) return;
    setStatusUpdate((p) => ({ ...p, status: p.status || 'recommended' }));
  }, [breSuggestsRecommend, gates.complete, isReadOnly, setStatusUpdate, statusUpdate.status, alreadySanctioned, isDraft]);

  // After sanction: auto-select Send offer
  useEffect(() => {
    if (isReadOnly || !alreadySanctioned || isDraft) return;
    if (statusUpdate.status === 'offer_sent' || statusUpdate.status === 'rejected') return;
    setStatusUpdate((p) => ({ ...p, status: 'offer_sent' }));
  }, [alreadySanctioned, isReadOnly, setStatusUpdate, statusUpdate.status, isDraft]);

  // Clear recommend/approve if BRE rejects
  useEffect(() => {
    if (!breBlocksRecommend) return;
    if (alreadySanctioned || ['recommended', 'approved', 'offer_sent'].includes(appStatus)) return;
    if (['recommended', 'approved', 'offer_sent'].includes(statusUpdate.status)) {
      setStatusUpdate((p) => ({ ...p, status: 'rejected' }));
    }
  }, [breBlocksRecommend, setStatusUpdate, statusUpdate.status, appStatus, alreadySanctioned]);

  // Draft / telecaller: only reject is allowed — pre-select so the button is not stuck disabled.
  useEffect(() => {
    if (isReadOnly) return;
    if (!(isDraft || roleCode === 'telecaller')) return;
    if (statusUpdate.status === 'rejected') return;
    setStatusUpdate((p) => ({ ...p, status: 'rejected' }));
  }, [isDraft, roleCode, isReadOnly, setStatusUpdate, statusUpdate.status]);

  // Blacklist modal state
  const [showBlacklistDialog, setShowBlacklistDialog] = useState(false);
  const [blacklistReason, setBlacklistReason] = useState('');
  const [blacklisting, setBlacklisting] = useState(false);
  const [showOverrideDialog, setShowOverrideDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);

  // Payout state
  const [payoutDialogAction, setPayoutDialogAction] = useState(null);
  const [payoutActionReason, setPayoutActionReason] = useState('');
  const [payoutActionBusy, setPayoutActionBusy] = useState(false);
  const [payoutActionError, setPayoutActionError] = useState('');
  const [payoutActionMessage, setPayoutActionMessage] = useState('');
  const [payoutHeldOverride, setPayoutHeldOverride] = useState(null);
  const [accountTeamVerified, setAccountTeamVerified] = useState(false);

  const offerSeedKeyRef = useRef('');
  const camDefaults = getCamLoanDefaults();

  // Load CAM data directly (single source of truth)
  const [camData, setCamData] = useState(null);

  useEffect(() => {
    const camId = applicationId || loanApp?.id;
    if (!camId) return;
    let cancelled = false;
    adminAPI
      .getApplicationCam(camId)
      .then((res) => {
        if (!cancelled && res) {
          setCamData(res.data || res);
        }
      })
      .catch((err) => {
        console.error('[ActionsTab] Failed to fetch CAM:', err);
      });
    return () => {
      cancelled = true;
    };
  }, [applicationId, loanApp?.id]);

  const camParticulars = camData?.particulars || null;

  useEffect(() => {
    if (!camParticulars || Object.keys(camParticulars).length === 0) return;
    const camAmt = positiveAmountOrEmpty(camParticulars.loan_recommended);
    const camTenure = finiteNumber(camParticulars.tenure_days);
    const camRoi = finiteNumber(camParticulars.roi_pct);
    const camFee = finiteNumber(camParticulars.admin_fee_pct);

    setStatusUpdate((prev) => {
      const next = { ...prev };
      if (camAmt != null && camAmt > 0) next.approvedAmount = camAmt;
      if (camTenure != null && camTenure > 0) next.tenureDays = String(camTenure);
      if (camRoi != null) next.interestRateDaily = String(camRoi);
      if (camFee != null) {
        next.feeBreakdown = { ...(prev.feeBreakdown || {}), process_fee: camFee };
      }
      return next;
    });
  }, [camParticulars, setStatusUpdate]);

  const isSendOffer = statusUpdate.status === 'offer_sent';

  // Seed offer from CAM particulars first; fall back to CAM policy defaults (no product catalog)
  useEffect(() => {
    if (!isSendOffer || !camDefaults) return;
    const seedKey = `offer:${applicationId || loanApp?.id || ''}:cam`;
    if (offerSeedKeyRef.current === seedKey || offerSeedKeyRef.current === `pending:${seedKey}`) return;
    offerSeedKeyRef.current = `pending:${seedKey}`;

    const limits = camDefaults;
    let cancelled = false;
    (async () => {
      let camFee = null;
      let camRoi = null;
      let camAmt = null;
      let camTenure = null;
      const camId = applicationId || loanApp?.id;
      if (camId) {
        try {
          const camRes = await adminAPI.getApplicationCam(camId);
          const particulars = (camRes?.data || camRes || {}).particulars || {};
          camFee = finiteNumber(particulars.admin_fee_pct);
          camRoi = finiteNumber(particulars.roi_pct);
          camAmt = positiveAmountOrEmpty(particulars.loan_recommended);
          camTenure = finiteNumber(particulars.tenure_days);
        } catch {
          camFee = null;
          camRoi = null;
        }
      }
      if (cancelled) return;

      const feeMap = {
        process_fee: camFee != null ? camFee : limits.admin_fee_pct,
      };

      const seededAmount = positiveAmountOrEmpty(
        camAmt,
        statusUpdate.approvedAmount,
        loanApp?.approved_amount,
        loanApp?.recommended_loan_amount,
        loanApp?.principal_amount,
        limits.amount_min
      );
      const amount = seededAmount ?? Number(limits.amount_min) ?? 0;
      const tenure = parseInt(
        camTenure || statusUpdate.tenureDays || loanApp?.tenure_days || limits.tenure_max_days,
        10
      );
      const rate = camRoi ?? parseFloat(
        statusUpdate.interestRateDaily ||
          loanApp?.applied_interest_rate_daily ||
          limits.roi_pct
      );

      offerSeedKeyRef.current = seedKey;
      setStatusUpdate((p) => ({
        ...p,
        productId: loanApp?.product_id || p.productId || limits.inert_product_id,
        feeBreakdown: feeMap,
        approvedAmount: Math.min(Math.max(amount, Number(limits.amount_min)), Number(limits.amount_max)),
        tenureDays: Math.min(Math.max(tenure, Number(limits.tenure_min_days)), Number(limits.tenure_max_days)),
        interestRateDaily: rate,
      }));
    })();

    return () => {
      cancelled = true;
      if (offerSeedKeyRef.current === `pending:${seedKey}`) offerSeedKeyRef.current = '';
    };
  }, [isSendOffer, camDefaults, loanApp, applicationId, setStatusUpdate, statusUpdate.productId, statusUpdate.approvedAmount, statusUpdate.tenureDays, statusUpdate.interestRateDaily]);

  const submitDecision = (e) => {
    if (camParticulars && Object.keys(camParticulars).length > 0) {
      const camAmt = positiveAmountOrEmpty(camParticulars.loan_recommended);
      const camTenure = finiteNumber(camParticulars.tenure_days);
      const camRoi = finiteNumber(camParticulars.roi_pct);
      const camFee = finiteNumber(camParticulars.admin_fee_pct);

      const overrides = {};
      if (camAmt != null && camAmt > 0) overrides.approvedAmount = camAmt;
      if (camTenure != null && camTenure > 0) overrides.tenureDays = String(camTenure);
      if (camRoi != null) overrides.interestRateDaily = String(camRoi);
      if (camFee != null) {
        overrides.feeBreakdown = { ...(statusUpdate.feeBreakdown || {}), process_fee: camFee };
      }
      handleStatusUpdate(e, overrides);
      return;
    }
    handleStatusUpdate(e);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (isDraft && statusUpdate.status !== 'rejected') {
      return;
    }
    if (statusUpdate.status === 'rejected') {
      setShowRejectDialog(true);
      return;
    }
    if (
      ['super_admin', 'org_admin'].includes(String(admin?.role_code || admin?.role || '').toLowerCase()) &&
      gatesBlockSave
    ) {
      setShowOverrideDialog(true);
      return;
    }
    submitDecision(e);
  };

  const confirmOverrideSubmit = (e) => {
    setShowOverrideDialog(false);
    if (statusUpdate.status === 'rejected') {
      setShowRejectDialog(true);
      return;
    }
    submitDecision(e);
  };

  const handleRejectConfirm = (rejectionReason) => {
    setShowRejectDialog(false);
    handleStatusUpdate({ preventDefault: () => {} }, { rejectionReason, status: 'rejected' });
  };

  const handleBlacklistCustomer = async () => {
    if (!blacklistReason.trim()) return;
    setBlacklisting(true);
    try {
      const resp = await adminAPI.blacklistFromApplication(loanApp.id, { reason: blacklistReason });
      if (resp.status === 1 || resp.data) {
        setShowBlacklistDialog(false);
        setBlacklistReason('');
        onUpdate?.();
        fetchApplication(true);
      }
    } catch (err) {
      alert(err?.response?.data?.message || err.message || 'Failed to blacklist');
    } finally {
      setBlacklisting(false);
    }
  };

  // Values from CAM & Application
  const loanApplied = camParticulars?.loan_applied || loanApp?.principal_amount;
  const loanRecommended = camParticulars?.loan_recommended || loanApp?.recommended_loan_amount || loanApp?.approved_amount;
  const tenureDays = camParticulars?.tenure_days || statusUpdate.tenureDays;
  const roiPct = camParticulars?.roi_pct != null ? `${camParticulars.roi_pct}%/day` : `${statusUpdate.interestRateDaily || '1.0'}%/day`;
  const platformFeePct = camParticulars?.admin_fee_pct != null ? `${camParticulars.admin_fee_pct}%` : '10%';
  const platformFeeAmt = camParticulars?.net_admin_fee || camParticulars?.admin_fee_with_gst;
  const netDisbursal = camParticulars?.net_disb_amount;
  const repayAmount = camParticulars?.repay_amount;
  const disbursalDate = camParticulars?.disbursal_date || '—';
  const repayDate = camParticulars?.repay_date || '—';

  const primaryStatusBadgeClass = (() => {
    if (['approved', 'offer_sent', 'offer_accepted', 'esign_completed', 'disbursed'].includes(appStatus)) {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
    if (['rejected', 'cancelled', 'closed'].includes(appStatus)) {
      return 'bg-rose-50 text-rose-700 border-rose-200';
    }
    return 'bg-amber-50 text-amber-700 border-amber-200';
  })();

  return (
    <div className="space-y-3 max-w-7xl mx-auto pb-6 font-sans text-slate-800">

      {/* ========================================================================= */}
      {/* 1. COMPACT APPLICATION HEADER WITH SMOOTH CORNER BLACKLIST BUTTON */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-lg border border-slate-200 px-3.5 py-2.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="text-sm font-bold text-slate-900 tracking-tight">
            {userData?.full_name || 'Customer'}
          </span>
          <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
            {loanApp?.loan_application_number ? `LAN: ${loanApp.loan_application_number}` : `APP #${loanApp?.id || applicationId}`}
          </span>
          <Badge variant="outline" className={cn('text-[11px] font-semibold uppercase px-2 py-0.5 border', primaryStatusBadgeClass)}>
            {appStatus.replace(/_/g, ' ')}
          </Badge>
          <span className="text-slate-300">|</span>
          <span className="text-xs text-slate-500">
            Applied: <strong className="font-mono text-slate-800">₹{formatInr(loanApplied)}</strong> · Recommended:{' '}
            <strong className="font-mono text-emerald-700">₹{formatInr(loanRecommended)}</strong>
          </span>
        </div>

        {/* Small, smooth corner Blacklist button */}
        {!['rejected', 'closed', 'cancelled'].includes(appStatus) && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setShowBlacklistDialog(true)}
            className="h-7 px-2 text-[11px] font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 border border-transparent hover:border-rose-200 rounded-md transition-all flex items-center gap-1.5"
          >
            <ShieldBan className="w-3.5 h-3.5" />
            Blacklist
          </Button>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 2. COMPACT 2-COLUMN GRID: CAM TERMS (LEFT) + WORKFLOW ACTION (RIGHT) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-start">

        {/* Column 1: CAM Terms & Repayment Table */}
        <section className="bg-white rounded-lg border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-3.5 py-2 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              CAM Terms & Repayment
            </h3>
            {setActiveTab && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setActiveTab('cam')}
                className="h-6 px-2 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50"
              >
                Edit CAM →
              </Button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/40 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-2 px-3.5 font-semibold">Field</th>
                  <th className="py-2 px-3.5 font-semibold text-right">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                <tr className="hover:bg-slate-50/40">
                  <td className="py-2 px-3.5 font-medium text-slate-600">Loan Recommended</td>
                  <td className="py-2 px-3.5 text-right font-mono font-bold text-emerald-700">
                    ₹{formatInr(loanRecommended)}
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/40">
                  <td className="py-2 px-3.5 font-medium text-slate-600">Tenure</td>
                  <td className="py-2 px-3.5 text-right font-mono font-medium text-slate-800">
                    {tenureDays ? `${tenureDays} days` : '—'}
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/40">
                  <td className="py-2 px-3.5 font-medium text-slate-600">Interest Rate</td>
                  <td className="py-2 px-3.5 text-right font-mono font-medium text-slate-800">
                    {roiPct}
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/40">
                  <td className="py-2 px-3.5 font-medium text-slate-600">Platform Fee + GST</td>
                  <td className="py-2 px-3.5 text-right font-mono font-medium text-slate-800">
                    {platformFeeAmt ? `₹${formatInr(platformFeeAmt)} (${platformFeePct})` : `${platformFeePct}`}
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/40">
                  <td className="py-2 px-3.5 font-medium text-slate-600">Net Disbursal</td>
                  <td className="py-2 px-3.5 text-right font-mono font-bold text-emerald-700">
                    ₹{formatInr(netDisbursal)}
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/40">
                  <td className="py-2 px-3.5 font-medium text-slate-600">Total Repayment</td>
                  <td className="py-2 px-3.5 text-right font-mono font-bold text-slate-900">
                    ₹{formatInr(repayAmount)}
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/40">
                  <td className="py-2 px-3.5 font-medium text-slate-600">Disbursal Date</td>
                  <td className="py-2 px-3.5 text-right font-medium text-slate-800">
                    {disbursalDate}
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/40">
                  <td className="py-2 px-3.5 font-medium text-slate-600">Repayment Date</td>
                  <td className="py-2 px-3.5 text-right font-medium text-slate-800">
                    {repayDate}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-2 divide-x divide-slate-200 border-t border-slate-200 bg-slate-50/70 p-2.5">
            <div className="pr-3">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 block">
                Net Disbursal
              </span>
              <span className="text-base font-bold font-mono text-emerald-700">
                ₹{formatInr(netDisbursal)}
              </span>
            </div>
            <div className="pl-3 text-right">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 block">
                Total Repay
              </span>
              <span className="text-base font-bold font-mono text-slate-900">
                ₹{formatInr(repayAmount)}
              </span>
            </div>
          </div>
        </section>

        {/* Column 2: Application Decision & Workflow */}
        <section className="bg-white rounded-lg border border-slate-200 shadow-2xs p-3.5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              Application Decision & Workflow
            </h3>
            {loanApp?.loan_application_number && (
              <Badge variant="outline" className="font-mono text-[10px] font-semibold bg-emerald-50 text-emerald-800 border-emerald-200">
                LAN Issued
              </Badge>
            )}
          </div>

          {/* Context Banners */}
          {isDraft && (
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-300 flex items-start gap-2">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-[11px] text-amber-900 leading-tight">
                <strong>Application in Draft.</strong> The customer has not completed all required steps and has not submitted the application. Review, approval, and offer actions are locked until the customer completes and submits the application.
              </div>
            </div>
          )}

          {breBlocksRecommend && !alreadySanctioned && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2">
              <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
              <div className="text-[11px] text-rose-900 leading-tight">
                <strong>BRE: Not Eligible.</strong> Approval is blocked. Reject application or use Super Admin override.
              </div>
            </div>
          )}

          {needsGatesForStatus && !allPrerequisitesMet && !skipGatesForSanctionedOffer && (
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2">
              <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-[11px] text-amber-900 leading-tight">
                <strong>Verification Incomplete.</strong> {pendingGates.length} check(s) pending: {pendingGates.map((g) => g.label).join(', ')}.
              </div>
            </div>
          )}

          {isSendOffer && (
            <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200 space-y-1.5">
              <div className="flex items-center gap-1.5 text-emerald-950 font-semibold text-xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Sanctioned Offer Ready</span>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center text-xs">
                <div className="bg-white p-1.5 rounded border border-emerald-100">
                  <span className="text-[9px] text-slate-400 block font-semibold uppercase">Loan</span>
                  <span className="font-bold font-mono text-slate-900 text-xs">₹{formatInr(loanRecommended)}</span>
                </div>
                <div className="bg-white p-1.5 rounded border border-emerald-100">
                  <span className="text-[9px] text-slate-400 block font-semibold uppercase">Tenure</span>
                  <span className="font-bold font-mono text-slate-900 text-xs">{tenureDays}d</span>
                </div>
                <div className="bg-white p-1.5 rounded border border-emerald-100">
                  <span className="text-[9px] text-slate-400 block font-semibold uppercase">Disbursal</span>
                  <span className="font-bold font-mono text-emerald-700 text-xs">₹{formatInr(netDisbursal)}</span>
                </div>
                <div className="bg-white p-1.5 rounded border border-emerald-100">
                  <span className="text-[9px] text-slate-400 block font-semibold uppercase">Repay</span>
                  <span className="font-bold font-mono text-slate-900 text-xs">₹{formatInr(repayAmount)}</span>
                </div>
              </div>
            </div>
          )}

          {awaitingRevision && pendingRevision && (
            <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-amber-900">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Customer Revision Request
              </div>
              <p className="text-[11px] text-amber-800">
                Requested: ₹{Number(pendingRevision.requestedAmount || 0).toLocaleString('en-IN')} for {pendingRevision.requestedTenureDays || '—'} days.
              </p>
            </div>
          )}

          {/* Payout Controls (if payment_pending) */}
          {appStatus === 'payment_pending' && canManagePayoutCases && (
            <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                <span>Payout Controls</span>
                <span className="text-[10px] text-slate-500">Queue Active</span>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs"
                  onClick={() => {
                    setPayoutActionError('');
                    setAccountTeamVerified(false);
                    setPayoutDialogAction(payoutHeldOverride ? 'release' : 'hold');
                  }}
                >
                  {payoutHeldOverride ? 'Release Hold' : 'Place on Hold'}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs border-rose-200 text-rose-700 hover:bg-rose-50"
                  onClick={() => {
                    setPayoutActionError('');
                    setAccountTeamVerified(false);
                    setPayoutDialogAction('reject');
                  }}
                >
                  Reject Payout
                </Button>
              </div>
            </div>
          )}

          {/* Decision Form */}
          <form onSubmit={handleFormSubmit} className="space-y-3 pt-0.5">
            <div className="space-y-1">
              <label htmlFor="workflow-status-select" className="text-[11px] font-semibold text-slate-700 block">
                Workflow Action
              </label>
              <select
                id="workflow-status-select"
                value={statusUpdate.status || ''}
                onChange={(e) => setStatusUpdate((p) => ({ ...p, status: e.target.value }))}
                className="w-full h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-400"
              >
                {!(roleCode === 'telecaller' || isDraft) && (
                  <option value="" disabled>Select next workflow step...</option>
                )}
                {roleCode === 'telecaller' || isDraft ? (
                  <>
                    <option value="rejected">Reject application</option>
                  </>
                ) : alreadySanctioned ? (
                  <>
                    <option value="offer_sent">Send offer to customer</option>
                    <option value="rejected">Reject application</option>
                  </>
                ) : admin?.role === 'credit_manager' ? (
                  <>
                    <option value="under_review">Under Review</option>
                    <option value="pending_pd">Pending PD (Personal Discussion)</option>
                    {!hidePositiveOutcomes && (
                      <option value="recommended">Recommend Approval (Send to Underwriter)</option>
                    )}
                    <option value="rejected">Reject application</option>
                  </>
                ) : ['underwriter', 'approver'].includes(roleCode) ? (
                  <>
                    <option value="under_review">Under Review</option>
                    <option value="pending_pd">Pending PD (Personal Discussion)</option>
                    {!hidePositiveOutcomes && (
                      <option value="recommended">Recommend Approval</option>
                    )}
                    {!hidePositiveOutcomes && (
                      <option value="approved">Approve limit (Internal Sanction)</option>
                    )}
                    {!hidePositiveOutcomes && (
                      <option value="offer_sent">Send offer to customer</option>
                    )}
                    <option value="rejected">Reject application</option>
                  </>
                ) : (
                  <>
                    <option value="under_review">Under Review</option>
                    {!hidePositiveOutcomes && (
                      <option value="recommended">Recommended (Send to Underwriter)</option>
                    )}
                    {!hidePositiveOutcomes && (
                      <option value="offer_sent">Send offer to customer</option>
                    )}
                    {!hidePositiveOutcomes && (
                      <option value="approved">Approve limit (Internal Sanction)</option>
                    )}
                    <option value="rejected">Reject application</option>
                  </>
                )}
              </select>
              {statusUpdate.status && STATUS_OPTION_HELP[statusUpdate.status] && (
                <p className="text-[10px] text-slate-500">
                  {STATUS_OPTION_HELP[statusUpdate.status]}
                </p>
              )}
            </div>

            {statusUpdate.status && statusUpdate.status !== 'rejected' && (
              <div className="space-y-1">
                <label htmlFor="workflow-remarks" className="text-[11px] font-semibold text-slate-700 block">
                  Remarks / Internal Notes
                </label>
                <Textarea
                  id="workflow-remarks"
                  className="rounded-md min-h-[56px] border-slate-200 bg-white text-xs p-2.5 focus:outline-none focus:ring-1 focus:ring-slate-400"
                  value={statusUpdate.remarks}
                  onChange={(e) => setStatusUpdate((p) => ({ ...p, remarks: e.target.value }))}
                  placeholder="Enter remarks or approval notes..."
                />
              </div>
            )}

            {(error || message) && (
              <Alert
                id="decision-result"
                variant={error ? 'destructive' : 'default'}
                className="py-2"
              >
                <AlertDescription className="text-xs">{error || message}</AlertDescription>
              </Alert>
            )}

            <Button
              id="decision-submit"
              type="submit"
              disabled={
                updating ||
                !statusUpdate.status ||
                (isDraft && statusUpdate.status !== 'rejected') ||
                (statusUpdate.status !== 'rejected' &&
                  gatesBlockSave &&
                  !['super_admin', 'org_admin'].includes(roleCode))
              }
              className="w-full h-9 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-all shadow-2xs flex items-center justify-center gap-1.5"
            >
              {updating ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Saving…
                </>
              ) : statusUpdate.status === 'rejected' ? (
                <>
                  <XCircle className="w-3.5 h-3.5" />
                  REVIEW & REJECT
                </>
              ) : isDraft ? (
                <>
                  <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                  SELECT REJECT TO CLOSE DRAFT
                </>
              ) : ['super_admin', 'org_admin'].includes(roleCode) && gatesBlockSave ? (
                <>
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                  DIRECT OVERRIDE & SAVE
                </>
              ) : isSendOffer ? (
                <>
                  <Mail className="w-3.5 h-3.5" />
                  SEND OFFER TO CUSTOMER
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  SAVE DECISION
                </>
              )}
            </Button>
          </form>
        </section>

      </div>

      {/* ========================================================================= */}
      {/* MODALS */}
      {/* ========================================================================= */}

      {/* Blacklist Confirmation Dialog */}
      <Dialog open={showBlacklistDialog} onOpenChange={setShowBlacklistDialog}>
        <DialogContent className="sm:max-w-md bg-white rounded-lg border border-slate-200 p-4">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold text-rose-700 flex items-center gap-1.5">
              <ShieldBan className="w-4 h-4" /> Blacklist Customer
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 mt-1">
              Permanently blocks this customer&apos;s PAN & mobile from future applications. The current application will be auto-rejected.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2.5 pt-1">
            <div className="p-2.5 bg-rose-50 border border-rose-100 rounded text-xs">
              <p className="font-semibold text-rose-950">{userData?.full_name || 'Customer'}</p>
              <p className="text-slate-600 mt-0.5">Mobile: {userData?.mobile || '—'} · PAN: {userData?.profile?.pancard || userData?.pancard || '—'}</p>
            </div>

            <div className="space-y-1">
              <label htmlFor="blacklist-reason-textarea" className="text-xs font-semibold text-slate-700 block">
                Reason (Required)
              </label>
              <Textarea
                id="blacklist-reason-textarea"
                placeholder="Specify reason for blacklisting..."
                value={blacklistReason}
                onChange={(e) => setBlacklistReason(e.target.value)}
                className="min-h-[75px] rounded border-rose-200 bg-rose-50/20 text-xs focus:ring-rose-200"
              />
            </div>
          </div>

          <DialogFooter className="mt-3 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowBlacklistDialog(false)}
              className="text-xs h-8"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleBlacklistCustomer}
              disabled={blacklisting || !blacklistReason.trim()}
              className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold px-3 h-8"
            >
              {blacklisting ? <RefreshCw className="w-3 h-3 animate-spin mr-1" /> : <ShieldBan className="w-3 h-3 mr-1" />}
              {blacklisting ? 'Processing…' : 'Confirm Blacklist'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Super Admin Emergency Override Dialog */}
      <Dialog open={showOverrideDialog} onOpenChange={setShowOverrideDialog}>
        <DialogContent className="sm:max-w-md rounded-lg p-4 border border-amber-200">
          <DialogHeader>
            <DialogTitle className="text-sm font-semibold text-amber-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-amber-600" /> Super Admin Emergency Override
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600 mt-1">
              Verification checklist is incomplete. Saving without full verification is logged for audit purposes.
            </DialogDescription>
          </DialogHeader>

          <div className="py-2">
            <ul className="text-xs text-amber-950 space-y-1 list-disc list-inside bg-amber-50 p-2 rounded border border-amber-200">
              {pendingGates.map((g) => (
                <li key={g.key}>{g.label}</li>
              ))}
            </ul>
          </div>

          <DialogFooter className="gap-2 mt-2">
            <Button variant="outline" size="sm" onClick={() => setShowOverrideDialog(false)} className="text-xs h-8">
              Cancel
            </Button>
            <Button onClick={confirmOverrideSubmit} disabled={updating} className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold h-8">
              Confirm Override & Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Application Dialog */}
      <RejectApplicationDialog
        open={showRejectDialog}
        onOpenChange={setShowRejectDialog}
        onConfirm={handleRejectConfirm}
        updating={updating}
      />

      {/* Payout Case Dialog */}
      <Dialog
        open={Boolean(payoutDialogAction)}
        onOpenChange={(open) => {
          if (!open && !payoutActionBusy) {
            setPayoutDialogAction(null);
            setPayoutActionReason('');
            setPayoutActionError('');
            setAccountTeamVerified(false);
          }
        }}
      >
        <DialogContent className="sm:max-w-md rounded-lg border-slate-200 p-4">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold text-slate-900">
              {payoutDialogAction === 'hold'
                ? 'Place Case on Hold'
                : payoutDialogAction === 'release'
                ? 'Release Case Hold'
                : 'Reject and Cancel Payout'}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 mt-1">
              {payoutDialogAction === 'hold'
                ? 'Case remains in payment queue but hidden from payout-ready list.'
                : payoutDialogAction === 'release'
                ? 'Returns case to payout-ready queue.'
                : 'Cancels case as customer withdrawal.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-2">
            <label htmlFor="payout-reason-textarea" className="text-xs font-semibold text-slate-700 block">
              Reason
            </label>
            <Textarea
              id="payout-reason-textarea"
              value={payoutActionReason}
              onChange={(e) => setPayoutActionReason(e.target.value)}
              rows={3}
              maxLength={500}
              placeholder="Enter reason..."
              className="text-xs"
            />
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setPayoutDialogAction(null);
                setAccountTeamVerified(false);
              }}
              disabled={payoutActionBusy}
              className="text-xs h-8"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              className={payoutDialogAction === 'reject' ? 'bg-rose-600 text-white hover:bg-rose-700 text-xs h-8' : 'bg-slate-900 text-white hover:bg-slate-800 text-xs h-8'}
              onClick={async () => {
                const reason = payoutActionReason.trim();
                if (!payoutDialogAction || reason.length < 3) {
                  setPayoutActionError('Please enter a reason (at least 3 characters).');
                  return;
                }
                setPayoutActionBusy(true);
                setPayoutActionError('');
                setPayoutActionMessage('');
                try {
                  await adminAPI.updateDisbursalPayoutCase(loanApp.id, {
                    action: payoutDialogAction,
                    reason,
                    accountTeamVerified: payoutDialogAction === 'reject' && roleCode === 'super_admin' && accountTeamVerified,
                  });
                  setPayoutHeldOverride(payoutDialogAction === 'hold');
                  setPayoutActionMessage(
                    payoutDialogAction === 'hold'
                      ? 'Case placed on hold.'
                      : payoutDialogAction === 'release'
                      ? 'Hold released. Case is back in payout-ready.'
                      : 'Case cancelled as customer withdrawal.'
                  );
                  setPayoutDialogAction(null);
                  setPayoutActionReason('');
                  setAccountTeamVerified(false);
                  onUpdate?.();
                  await fetchApplication(true);
                } catch (err) {
                  setPayoutActionError(err?.response?.data?.message || err.message || 'Could not update payout case.');
                } finally {
                  setPayoutActionBusy(false);
                }
              }}
              disabled={payoutActionBusy || payoutActionReason.trim().length < 3}
            >
              {payoutActionBusy ? <RefreshCw className="w-3 h-3 animate-spin mr-1" /> : null}
              {payoutDialogAction === 'hold' ? 'Place on Hold' : payoutDialogAction === 'release' ? 'Release Hold' : 'Confirm'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
