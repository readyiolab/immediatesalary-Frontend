/**
 * Mirrors Backend CAM_POLICY_DEFAULTS loan bounds / fee fallbacks.
 * Staff-edited values live on the case CAM; these are seed fallbacks only.
 */
export const CAM_LOAN_DEFAULTS = Object.freeze({
  amount_min: 2000,
  amount_max: 50000,
  tenure_min_days: 5,
  tenure_max_days: 45,
  roi_pct: 1,
  admin_fee_pct: 10,
  /** Inert history column on applications — not a catalog. */
  inert_product_id: 1,
  scheme_name: 'Salary Advance Loan',
});

export function getCamLoanDefaults() {
  return { ...CAM_LOAN_DEFAULTS };
}
