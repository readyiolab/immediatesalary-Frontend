import { adminUi } from '@/config/adminUiTokens';

/** Collections design tokens — use inside `.collections-shell` */
export const collectionUi = {
  ...adminUi,

  page: 'space-y-7',
  shell: 'collections-shell',

  /* Surfaces */
  card: 'coll-card bg-white border border-[#E2E8F0] rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
  cardPad: 'p-5',
  sectionGap: 'space-y-7',

  /* Typography */
  pageTitle: 'text-[26px] sm:text-[28px] font-semibold tracking-tight text-[#0F172A]',
  pageSubtitle: 'text-sm text-[#64748B] mt-1.5 max-w-2xl leading-relaxed',
  sectionTitle: 'text-base sm:text-lg font-semibold tracking-tight text-[#0F172A]',
  sectionSubtitle: 'text-[13px] text-[#64748B] mt-0.5',
  body: 'text-sm text-[#0F172A]',
  muted: 'text-[13px] text-[#64748B]',

  /* KPI */
  kpiGrid: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5',
  kpiGrid6: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-6 gap-5',
  kpiCell:
    'coll-card flex flex-col h-full min-w-0 bg-white border border-[#E2E8F0] rounded-xl px-4 sm:px-5 py-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors',
  kpiLabel: 'text-[11px] font-medium leading-snug text-[#64748B]',
  kpiValue: 'text-xl sm:text-2xl font-semibold tabular-nums tracking-tight text-[#0F172A] mt-2 leading-tight',
  kpiHint: 'text-[11px] leading-snug text-[#64748B] mt-2 line-clamp-2',
  kpiIconWell: 'inline-flex h-9 w-9 items-center justify-center rounded-lg shrink-0',

  /* Filters / segments */
  filterBar:
    'flex flex-wrap items-end gap-3 coll-card bg-white border border-[#E2E8F0] rounded-xl px-4 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
  segmentGroup:
    'inline-flex flex-wrap items-center gap-0.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1',
  segmentBtn:
    'coll-focus-ring px-3 py-1.5 text-xs font-medium text-[#64748B] rounded-md transition-all hover:text-[#0F172A]',
  segmentBtnActive:
    'bg-white text-[#172554] shadow-sm border border-[#E2E8F0] font-semibold',

  /* Tables */
  tableShell:
    'coll-card overflow-hidden bg-white border border-[#E2E8F0] rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
  tablePagination: 'bg-white border-t border-[#E2E8F0] text-[#64748B]',
  tableHead: 'bg-[#F8FAFC] text-[12px] font-semibold uppercase tracking-wide text-[#64748B]',
  tableCell: 'px-4 py-3.5 text-sm text-[#0F172A]',
  tableRowHover: 'hover:bg-[#F8FAFC]/80 transition-colors',
  amount: 'tabular-nums text-right font-semibold text-[#059669]',

  /* Misc */
  badgeSuccess: 'inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 text-[11px] font-semibold',
  badgeWarning: 'inline-flex items-center gap-1 rounded-full bg-amber-50 text-amber-700 border border-amber-100 px-2 py-0.5 text-[11px] font-semibold',
  badgeDanger: 'inline-flex items-center gap-1 rounded-full bg-red-50 text-red-700 border border-red-100 px-2 py-0.5 text-[11px] font-semibold',
  badgeNeutral: 'inline-flex items-center gap-1 rounded-full bg-slate-50 text-slate-600 border border-slate-200 px-2 py-0.5 text-[11px] font-semibold',
};

export function formatQueueDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const label = date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.round((today.getTime() - start.getTime()) / 86400000);
  if (days > 0) return `${label} · ${days} day${days === 1 ? '' : 's'} overdue`;
  return label;
}

export function formatInr(value, options = {}) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '₹0';
  return `₹${n.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: options.decimals ?? 0,
  })}`;
}

export function formatCollectionsDate(date = new Date()) {
  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
