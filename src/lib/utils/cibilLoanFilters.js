/**
 * CIBIL loan filters — reuse CRIF predicates on adapted tradelines.
 */
import { filterTradelines } from './crifLoanGroups';
import { adaptCibilTradeline } from './cibilToCrifViewModel';

export const EMPTY_CIBIL_LOAN_FILTERS = {
  search: '',
  status: 'all',
  overdue: 'all',
  category: 'all',
};

/** @deprecated use adaptCibilTradeline — kept for callers expecting filter-only shape */
export function toCrifFilterShape(tl) {
  const adapted = adaptCibilTradeline(tl);
  if (!adapted) return {};
  return {
    account_type: adapted.account_type,
    credit_guarantor: adapted.credit_guarantor,
    account_number: adapted.account_number,
    status: adapted.status,
    sanctioned_amount: adapted.sanctioned_amount,
    current_balance: adapted.current_balance,
    overdue_amount: adapted.overdue_amount,
    dpd: adapted.dpd,
  };
}

/**
 * Filter already-adapted (CRIF-shaped) tradelines, or raw CIBIL camelCase rows.
 * @returns {object[]} same shape as input rows that match
 */
export function filterCibilTradelines(tradelines, filters = {}) {
  const list = Array.isArray(tradelines) ? tradelines : [];
  if (!list.length) return [];

  // Already CRIF-shaped if account_type or credit_guarantor present without accountType
  const needsAdapt = list.some(
    (t) => t && t.accountType != null && t.account_type == null && t.credit_guarantor == null
  );

  if (!needsAdapt) {
    return filterTradelines(list, filters);
  }

  const adapted = list.map((tl) => ({
    ...adaptCibilTradeline(tl),
    _source: tl,
  }));

  return filterTradelines(adapted, filters).map((row) => row._source);
}

export function cibilLoanFiltersActive(filters = {}) {
  return (
    Boolean(String(filters.search || '').trim()) ||
    (filters.status && filters.status !== 'all') ||
    (filters.overdue && filters.overdue !== 'all') ||
    (filters.category && filters.category !== 'all')
  );
}
