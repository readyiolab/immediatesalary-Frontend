const asArray = (value) => (Array.isArray(value) ? value : value && typeof value === 'object' ? [value] : []);

function amount(value) {
  const match = String(value ?? '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : 0;
}

function dateIso(value) {
  const text = String(value || '').trim();
  const match = text.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
  if (match) return `${match[3]}-${match[2]}-${match[1]}`;
  return /^\d{4}-\d{2}-\d{2}/.test(text) ? text.slice(0, 10) : null;
}

export function crifRawReportViewModel(rawValue) {
  let raw = rawValue;
  if (typeof raw === 'string') {
    try { raw = JSON.parse(raw); } catch { return null; }
  }
  if (!raw || typeof raw !== 'object') return null;
  const payload = raw.data?.credit_report ? raw.data : raw.credit_report ? raw : raw;
  const report = payload.data?.credit_report || payload.credit_report || payload;
  const responseRows = asArray(report.RESPONSES?.RESPONSE);
  const tradelines = responseRows.map((row) => {
    const loan = row?.['LOAN-DETAILS'] || row?.LOAN_DETAILS || row || {};
    const statusText = String(loan['ACCOUNT-STATUS'] || loan.account_status || '').toLowerCase();
    return {
      account_type: loan['ACCT-TYPE'] || loan.account_type || 'Unknown',
      account_number: loan['ACCT-NUMBER'] || loan.account_number || null,
      credit_guarantor: loan['CREDIT-GUARANTOR'] || loan.credit_guarantor || null,
      sanctioned_amount: amount(loan['DISBURSED-AMT'] ?? loan['SANCTIONED-AMT'] ?? loan.sanctioned_amount),
      current_balance: amount(loan['CURRENT-BAL'] ?? loan.current_balance),
      overdue_amount: amount(loan['OVERDUE-AMT'] ?? loan.overdue_amount),
      status: /closed|inactive|settled|written.?off/.test(statusText) ? 'closed' : 'active',
      dpd: 0,
      secured: /secured/i.test(String(loan['SECURITY-STATUS'] || '')),
      open_date: dateIso(loan['DISBURSED-DT'] || loan['DATE-OPENED'] || loan.open_date),
      closed_date: dateIso(loan['CLOSED-DATE'] || loan.closed_date),
      report_date: dateIso(loan['DATE-REPORTED'] || loan['DATE-REPORTED'] || loan.report_date),
      installment_amt: loan['INSTALLMENT-AMT'] || loan.installment_amt || null,
      obligation: amount(loan.OBLIGATION ?? loan.obligation),
      payment_history: loan['COMBINED-PAYMENT-HISTORY'] || loan.combined_payment_history || null,
    };
  });
  const summary = report['ACCOUNTS-SUMMARY'] || report.ACCOUNTS_SUMMARY || {};
  const primary = summary['PRIMARY-ACCOUNTS-SUMMARY'] || summary.primary_accounts_summary || {};
  const derived = summary['DERIVED-ATTRIBUTES'] || summary.derived_attributes || {};
  const inquiries = asArray(report['INQUIRY-HISTORY']?.HISTORY || report['INQUIRY-HISTORY']?.history || report.INQUIRY_HISTORY?.history);
  const inquiries6m = Number(derived['INQUIRIES-IN-LAST-SIX-MONTHS'] ?? derived['INQURIES-IN-LAST-SIX-MONTHS']);
  const totalAccounts = Number(primary['PRIMARY-NUMBER-OF-ACCOUNTS'] ?? primary['NUMBER-OF-ACCOUNTS']);
  const activeAccounts = Number(primary['PRIMARY-ACTIVE-NUMBER-OF-ACCOUNTS'] ?? primary['ACTIVE-ACCOUNTS']);
  const closedAccounts = Number(primary['PRIMARY-CLOSED-NUMBER-OF-ACCOUNTS'] ?? primary['CLOSED-ACCOUNTS']);
  const overdueAccounts = Number(primary['PRIMARY-OVERDUE-NUMBER-OF-ACCOUNTS'] ?? primary['OVERDUE-ACCOUNTS']);
  const overdueFromSummary = amount(primary['PRIMARY-OVERDUE-AMOUNT'] ?? primary['PRIMARY-OVERDUE-AMT'] ?? primary['OVERDUE-AMOUNT']);
  return {
    tradelines,
    inquiry_history: inquiries.map((item) => ({
      lender_name: item['LENDER-NAME'] || item.LENDER_NAME || item.lender_name || null,
      inquiry_date: item['INQUIRY-DATE'] || item['INQUIRY-DT'] || item.INQUIRY_DATE || item.inquiry_date || null,
      purpose: item.PURPOSE || item['CREDIT-INQ-PURPS-TYPE'] || item.purpose || null,
      amount: item.AMOUNT || item.amount || null,
    })),
    summary: {
      totalAccounts: Number.isFinite(totalAccounts) ? totalAccounts : tradelines.length,
      activeAccounts: Number.isFinite(activeAccounts) ? activeAccounts : tradelines.filter((row) => row.status === 'active').length,
      closedAccounts: Number.isFinite(closedAccounts) ? closedAccounts : tradelines.filter((row) => row.status === 'closed').length,
      overdueAccounts: Number.isFinite(overdueAccounts) ? overdueAccounts : tradelines.filter((row) => row.overdue_amount > 0).length,
      inquiries6m: Number.isFinite(inquiries6m) ? inquiries6m : inquiries.length,
      totalOverdueAmount: overdueFromSummary || tradelines.reduce((sum, row) => sum + row.overdue_amount, 0),
    },
  };
}

export function mergeCrifTradelines(normalizedRows, rawRows) {
  const rows = Array.isArray(normalizedRows) ? normalizedRows : [];
  const fallbackRows = Array.isArray(rawRows) ? rawRows : [];
  const rawByAccount = new Map(
    fallbackRows
      .filter((row) => row?.account_number)
      .map((row) => [String(row.account_number).trim(), row])
  );
  return rows.map((row) => {
    const fallback = row?.account_number
      ? rawByAccount.get(String(row.account_number).trim())
      : null;
    if (!fallback) return row;
    return {
      ...row,
      credit_guarantor: row.credit_guarantor || fallback.credit_guarantor,
      account_type: row.account_type || fallback.account_type,
      installment_amt: row.installment_amt || fallback.installment_amt,
      open_date: row.open_date || fallback.open_date,
      closed_date: row.closed_date || fallback.closed_date,
      payment_history: row.payment_history || fallback.payment_history,
    };
  });
}
