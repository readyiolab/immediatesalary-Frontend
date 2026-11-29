/**
 * Adapt Vio CIBIL mapped report (camelCase) into CRIF-shaped view model
 * for shared GroupedLoanTable / EnquirySummary / ConsumerInfoCard UI.
 */

function formatAddress(addr) {
  if (!addr) return null;
  if (typeof addr === 'string') return addr;
  const parts = [addr.street, addr.city, addr.region, addr.postalCode].filter(Boolean);
  return parts.length ? parts.join(', ') : null;
}

export function adaptCibilTradeline(tl) {
  if (!tl || typeof tl !== 'object') return null;
  return {
    account_type: tl.accountType || tl.accountTypeCode || null,
    account_number: tl.accountNumber || null,
    credit_guarantor: tl.creditorName || null,
    status: tl.status || null,
    sanctioned_amount: tl.sanctionedAmount,
    current_balance: tl.currentBalance,
    overdue_amount: tl.amountPastDue,
    installment_amt: tl.emi,
    obligation: tl.obligation,
    open_date: tl.dateOpened || null,
    closed_date: tl.dateClosed || null,
    report_date: tl.dateReported || null,
    dpd: tl.dpd,
    ownership_ind: tl.ownership || null,
    _cibil: {
      accountTypeCode: tl.accountTypeCode || null,
      paymentFrequency: tl.paymentFrequency || null,
      assetClassification: tl.assetClassification || null,
      creditFacilityStatus: tl.creditFacilityStatus || null,
    },
  };
}

export function adaptCibilEnquiry(e) {
  if (!e || typeof e !== 'object') return null;
  const lender = e.subscriberName || null;
  return {
    inquiry_date: e.inquiryDate || null,
    lender_name: lender,
    member_name: lender, // crifExcelExport reads member_name
    purpose: e.inquiryType || null,
    loan_type: e.inquiryType || null,
    amount: e.amount,
  };
}

export function adaptCibilScoreFactor(f) {
  if (!f || typeof f !== 'object') return null;
  return {
    type: f.bureauCode || null,
    description: f.factor || f.explain || null,
  };
}

export function adaptCibilConsumer(borrower) {
  if (!borrower || typeof borrower !== 'object') return null;
  const addresses = Array.isArray(borrower.addresses) ? borrower.addresses : [];
  const firstAddr = formatAddress(addresses[0]);
  return {
    name: borrower.name || null,
    pan: borrower.pan || null,
    dob: borrower.dateOfBirth || null,
    gender: borrower.gender || null,
    phones: Array.isArray(borrower.phones) ? borrower.phones : [],
    emails: Array.isArray(borrower.emails) ? borrower.emails : [],
    voterId: null,
    address: firstAddr,
    addresses: addresses.map(formatAddress).filter(Boolean),
  };
}

/**
 * @param {object|null} report — API shape from getVioCibilReport
 * @returns {object|null} CRIF-like detail for shared UI blocks
 */
export function toCrifReportViewModel(report) {
  if (!report || typeof report !== 'object') return null;

  const tradelines = (Array.isArray(report.tradelines) ? report.tradelines : [])
    .map(adaptCibilTradeline)
    .filter(Boolean);

  const inquiry_history = (Array.isArray(report.enquiries) ? report.enquiries : [])
    .map(adaptCibilEnquiry)
    .filter(Boolean);

  const score_factors = (
    Array.isArray(report.scoreFactors)
      ? report.scoreFactors
      : Array.isArray(report.borrower?.scoreFactors)
        ? report.borrower.scoreFactors
        : []
  )
    .map(adaptCibilScoreFactor)
    .filter(Boolean);

  return {
    score: report.score,
    scoreName: report.scoreName || report.borrower?.scoreName || null,
    fetchedAt: report.fetchedAt || null,
    htmlUrl: report.htmlUrl || null,
    status: report.status || null,
    message: report.message || null,
    summary: report.summary || null,
    consumer: adaptCibilConsumer(report.borrower),
    tradelines,
    inquiry_history,
    score_factors,
    canRebuild: Boolean(report.canRebuild),
    checkId: report.checkId || null,
    error: report.error || null,
  };
}
