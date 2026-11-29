import React from 'react';
import { Button } from '@/components/ui/button';
import { Zap, RefreshCw, Copy, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';
import VerificationTile from './VerificationTile';

const TERMINAL_STATUSES = new Set(['disbursed', 'closed', 'rejected', 'offer_rejected', 'defaulted']);

const formatMandateAuthMode = (mode) => {
    const m = String(mode || '').toLowerCase().replace(/[\s_-]+/g, '');
    if (m === 'debitcard') return 'Debit Card';
    if (m === 'aadhaar' || m === 'aadhar') return 'Aadhaar';
    if (m === 'netbanking') return 'Netbanking';
    if (m === 'hosted') return 'Customer chooses on Razorpay / bank page';
    return mode || '—';
};

export default function MandateTile({
    mandateTileStatus,
    mandateSuccess,
    mandateAuthLink,
    isMockMandateLink,
    mandateRegistration,
    esignComplete,
    bankTileStatus,
    canClickMandateRegister,
    canReregisterMandate,
    hasExistingMandateAttempt,
    mandateDisableReason,
    mandateLastError,
    lastAction,
    error,
    message,
    /** Prefer applicationStatus; isClosed kept for callers that still pass it. */
    isClosed = false,
    applicationStatus = '',
    updating,
    runningAction,
    showManualMandateForm,
    setShowManualMandateForm,
    manualMandateRemark,
    setManualMandateRemark,
    handleAction,
    handleInitiateMandate,
    handleManualVerifyMandate,
    handleResendMandateAuthLink,
    setLastAction,
}) {
    // Do NOT use global isReadOnly — it flips true after e-sign and hid Step 6 forever.
    const caseTerminal =
        Boolean(isClosed) ||
        TERMINAL_STATUSES.has(String(applicationStatus || '').toLowerCase());
    const canAct = !caseTerminal;
    const manualVerifyPrereqsMet = Boolean(esignComplete && bankTileStatus === 'success');
    const manualVerifyHint = !esignComplete
        ? 'Complete step 5 (loan e-sign) before Manual Verify.'
        : bankTileStatus !== 'success'
            ? 'Complete Step 3 bank verification before Manual Verify.'
            : 'Mark e-mandate as verified manually (requires a remark).';

    const headerActions = canAct ? (
        showManualMandateForm && !mandateSuccess ? (
            <div className="flex flex-col items-stretch gap-1.5 max-w-[280px] w-full sm:w-auto">
                <input
                    type="text"
                    value={manualMandateRemark}
                    onChange={(e) => setManualMandateRemark(e.target.value)}
                    placeholder="Remark — reason for manual verify (min 10 chars)"
                    className="h-8 px-3 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-300 bg-white w-full"
                />
                <div className="flex flex-wrap gap-1.5">
                    <Button
                        onClick={() => {
                            handleAction(
                                () => handleManualVerifyMandate(manualMandateRemark),
                                'mandate_manual'
                            );
                            setShowManualMandateForm(false);
                            setManualMandateRemark('');
                        }}
                        disabled={updating || manualMandateRemark.trim().length < 10 || !manualVerifyPrereqsMet}
                        size="sm"
                        className="h-8 px-4 text-[9px] font-bold uppercase rounded-lg bg-amber-600 text-white hover:bg-amber-700"
                    >
                        {runningAction === 'mandate_manual' && <RefreshCw className="w-3 h-3 mr-1 animate-spin" />}
                        Confirm
                    </Button>
                    <Button
                        onClick={() => { setShowManualMandateForm(false); setManualMandateRemark(''); }}
                        size="sm"
                        variant="outline"
                        className="h-8 px-3 text-[9px] font-bold uppercase rounded-lg"
                    >
                        Cancel
                    </Button>
                </div>
            </div>
        ) : (
            <div className="flex flex-wrap items-center gap-1.5">
                <Button
                    onClick={() =>
                        handleAction(
                            () => handleInitiateMandate(),
                            'mandate'
                        )
                    }
                    disabled={!canClickMandateRegister || mandateSuccess}
                    size="sm"
                    className={cn(
                        'h-8 px-4 text-[9px] font-medium uppercase rounded-lg shadow-sm transition-all',
                        mandateSuccess
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                            : 'bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50'
                    )}
                    title={
                        mandateDisableReason ||
                        (hasExistingMandateAttempt
                            ? 'Create a new eNACH authorization link (old link may have timed out)'
                            : undefined)
                    }
                >
                    {runningAction === 'mandate' && <RefreshCw className="w-3 h-3 mr-1 animate-spin" />}
                    {mandateSuccess
                        ? 'Active'
                        : 'Setup eMandate'}
                </Button>
                {!mandateSuccess && (
                    <Button
                        onClick={() => setShowManualMandateForm(true)}
                        disabled={updating || !manualVerifyPrereqsMet}
                        size="sm"
                        variant="outline"
                        className="h-8 px-3 text-[9px] font-bold uppercase rounded-lg border-amber-300 text-amber-800 hover:bg-amber-50 disabled:opacity-50"
                        title={manualVerifyHint}
                    >
                        Manual Verify
                    </Button>
                )}
            </div>
        )
    ) : null;

    return (
        <VerificationTile
            stepNumber={6}
            title="Setup eMandate"
            subtitle="Bank Auto-Debit"
            icon={Zap}
            status={mandateTileStatus}
            description="Bank auto-debit (eNACH) for recurring monthly loan repayment."
            error={lastAction === 'mandate' || lastAction === 'mandate_manual' ? error : null}
            message={lastAction === 'mandate' || lastAction === 'mandate_manual' ? message : null}
            actions={headerActions}
            extraContent={!esignComplete ? (
                <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-[11px] text-amber-950 leading-relaxed">
                    <strong>Locked:</strong> Customer must complete loan agreement signing (step 5) before Setup eMandate.
                </div>
            ) : bankTileStatus !== 'success' ? (
                <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-[11px] text-amber-950 leading-relaxed">
                    <strong>Locked:</strong> Complete Step 3 bank verification before Setup eMandate.
                </div>
            ) : (
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    {mandateSuccess ? (
                        <p className="text-xs font-semibold text-emerald-700">
                            ✓ Bank Auto-Debit (eMandate) is active & verified.
                        </p>
                    ) : (
                        <p className="text-xs text-slate-600">
                            Click <strong>Setup eMandate</strong> to initiate bank auto-debit authorization for this customer.
                        </p>
                    )}
                </div>
            )}
        />
    );
}
