/** Local eNACH desk chrome — rounded + spaced; does not alter global collectionUi. */

export const enachUi = {
  page: 'space-y-5',
  panel: 'rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm',
  panelTight: 'rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm',
  header: 'rounded-xl border border-slate-200/80 bg-white px-5 py-5 shadow-sm',
  kpiGrid: 'grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4',
  kpiCell:
    'group rounded-xl border bg-white px-4 py-4 shadow-sm text-left transition-colors hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400',
  kpiLabel: 'text-[11px] font-semibold uppercase tracking-wide',
  kpiValue: 'text-2xl font-bold tabular-nums tracking-tight mt-2',
  kpiHint: 'text-xs tabular-nums mt-1.5',
  filterBar:
    'flex flex-wrap items-end gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-4 shadow-sm',
  segmentGroup: 'inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1',
  segmentBtn:
    'rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-slate-900',
  segmentBtnActive: 'bg-white text-slate-900 shadow-sm border border-slate-200',
  tabList:
    'flex w-full flex-wrap gap-1 rounded-xl border border-slate-200/80 bg-slate-50 p-1.5 h-auto',
  tabTrigger:
    'rounded-lg px-4 py-2.5 text-sm font-medium text-slate-500 data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-sm data-[state=active]:border data-[state=active]:border-slate-200',
  chip: 'min-w-[128px] rounded-xl border border-slate-200 bg-gradient-to-b from-white to-slate-50 px-3.5 py-3 text-left shadow-sm hover:border-sky-300 hover:shadow-md transition-all',
  tableShell: 'rounded-xl border border-slate-200/80 bg-white shadow-sm overflow-hidden',
  alertSoft: 'rounded-xl border border-sky-100 bg-sky-50/80 text-sky-950 shadow-sm',
  footerMeta: 'text-xs text-slate-500 px-1',
};

export const kpiTone = {
  sky: {
    cell: 'border-sky-200/80 hover:border-sky-300',
    label: 'text-sky-700',
    value: 'text-sky-950',
    hint: 'text-sky-600/80',
    accent: 'bg-sky-500',
  },
  amber: {
    cell: 'border-amber-200/80 hover:border-amber-300',
    label: 'text-amber-700',
    value: 'text-amber-950',
    hint: 'text-amber-700/80',
    accent: 'bg-amber-500',
  },
  emerald: {
    cell: 'border-emerald-200/80 hover:border-emerald-300',
    label: 'text-emerald-700',
    value: 'text-emerald-950',
    hint: 'text-emerald-700/80',
    accent: 'bg-emerald-500',
  },
  rose: {
    cell: 'border-rose-200/80 hover:border-rose-300',
    label: 'text-rose-700',
    value: 'text-rose-950',
    hint: 'text-rose-700/80',
    accent: 'bg-rose-500',
  },
  slate: {
    cell: 'border-slate-200/80 hover:border-slate-300',
    label: 'text-slate-500',
    value: 'text-slate-900',
    hint: 'text-slate-500',
    accent: 'bg-slate-400',
  },
};
