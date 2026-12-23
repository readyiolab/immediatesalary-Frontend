/**
 * Gates for applying bank UTR / punching disbursement from application profile.
 */

const PUNCH_ROLES = new Set(['operations', 'operations_manager', 'super_admin', 'org_admin', 'underwriter']);

export function normalizeStaffRole(role) {
  return String(role || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');
}

export function canPunchDisbursalRole(role) {
  return PUNCH_ROLES.has(normalizeStaffRole(role));
}

/**
 * Loan-level mandate_status only — matches assertMandateReadyForDisbursal.
 * Do not OR with mandateRegistration.status (stale registered rows can disagree with a failed loan).
 */
export function isMandateRegisteredForPunch(loanApp) {
  return String(loanApp?.mandate_status || '').toLowerCase() === 'registered';
}

/**
 * Same readiness as DisbursementTab / Disbursal Sheet: payment_pending + loan mandate registered.
 */
export function isLoanAgreementSignedForPunch(loanApp, esignDocs = []) {
  const applicationId = loanApp?.id;
  if (!applicationId) return false;
  return esignDocs.some(
    (doc) =>
      String(doc.loan_application_id) === String(applicationId) &&
      ['loan_agreement', 'combined_agreement'].includes(
        String(doc.document_type || '').toLowerCase()
      ) &&
      ['signed', 'completed', 'success'].includes(
        String(doc.esign_status || doc.status || '').toLowerCase()
      )
  );
}

export function isPunchReady({ loanApp, esignDocs } = {}) {
  if (!loanApp) return false;
  if (String(loanApp.application_status || '').toLowerCase() === 'disbursed') return false;
  if (String(loanApp.application_status || '').toLowerCase() !== 'payment_pending') return false;
  return (
    isMandateRegisteredForPunch(loanApp) &&
    isLoanAgreementSignedForPunch(loanApp, esignDocs)
  );
}

export function canShowPunchUpdateButton({ loanApp, esignDocs, role } = {}) {
  return canPunchDisbursalRole(role) && isPunchReady({ loanApp, esignDocs });
}
