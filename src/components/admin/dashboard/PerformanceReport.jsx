import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { ChevronDown } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const MONTH_NAMES = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];

function formatAxis(val) {
  const n = Number(val) || 0;
  if (n >= 10000000) return `${(n / 10000000).toFixed(n % 10000000 === 0 ? 0 : 1)}Cr`;
  if (n >= 100000) return `${(n / 100000).toFixed(n % 100000 === 0 ? 0 : 1)}L`;
  if (n >= 1000) return `${Math.round(n / 1000)}k`;
  return String(n);
}

function formatMoney(val) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(val || 0);
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const disbursed = payload.find((p) => p.dataKey === 'disbursed')?.value || 0;
  const recovered = payload.find((p) => p.dataKey === 'recovered')?.value || 0;
  const year = payload[0]?.payload?.ym?.slice(0, 4) || new Date().getFullYear();
  const monthLabel = MONTH_NAMES.includes(label)
    ? `${label.charAt(0)}${label.slice(1).toLowerCase()}`
    : label;

  return (
    <div className="rounded-lg bg-white px-3.5 py-3 shadow-[0_8px_30px_rgba(15,23,42,0.12)] border border-slate-100 min-w-[148px]">
      <p className="text-[11px] font-semibold text-slate-800 mb-2">
        {monthLabel} {year}
      </p>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-6 text-xs">
          <span className="text-slate-400">Disbursed</span>
          <span className="font-semibold text-slate-900 tabular-nums">{formatMoney(disbursed)}</span>
        </div>
        <div className="flex items-center justify-between gap-6 text-xs">
          <span className="text-slate-400">Recovered</span>
          <span className="font-semibold text-slate-900 tabular-nums">{formatMoney(recovered)}</span>
        </div>
      </div>
    </div>
  );
}

export default function PerformanceReport({ monthly = [], loading = false }) {
  const [range, setRange] = useState('year');
  const currentYear = String(new Date().getFullYear());

  const data = useMemo(() => {
    const rows = Array.isArray(monthly) ? monthly : [];
    if (range === 'year') {
      const filtered = rows.filter((r) => String(r.ym || '').startsWith(currentYear));
      if (filtered.length > 0) return filtered;
    }
    return rows;
  }, [monthly, range, currentYear]);

  return (
    <div className="bg-white rounded-lg border border-slate-100 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_rgba(15,23,42,0.04)] p-5 h-full">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h3 className="text-base font-semibold text-slate-900">Performance Report</h3>
        <DropdownMenu>
          <DropdownMenuTrigger className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50">
            {range === 'year' ? 'This Year' : 'Last 12 months'}
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setRange('year')}>This Year</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setRange('12m')}>Last 12 months</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="h-[280px] w-full min-w-0">
        {loading ? (
          <div className="h-full rounded-lg bg-slate-50 animate-pulse" />
        ) : (
          <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
            <LineChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 8 }}>
              <CartesianGrid vertical={false} stroke="#F1F5F9" />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: '#94A3B8', fontWeight: 500 }}
                dy={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: '#94A3B8' }}
                tickFormatter={formatAxis}
                width={40}
              />
              <Tooltip
                content={<ChartTooltip />}
                cursor={{ stroke: '#F3EFE9', strokeWidth: 40 }}
              />
              <Line
                type="monotone"
                dataKey="disbursed"
                name="Disbursed"
                stroke="#1A1A1A"
                strokeWidth={2.4}
                dot={false}
                activeDot={{ r: 5, fill: '#1A1A1A', stroke: '#fff', strokeWidth: 2 }}
              />
              <Line
                type="monotone"
                dataKey="recovered"
                name="Recovered"
                stroke="#C8B8A8"
                strokeWidth={2.4}
                dot={false}
                activeDot={{ r: 5, fill: '#C8B8A8', stroke: '#fff', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="flex items-center gap-5 mt-1 px-1">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="w-2.5 h-2.5 rounded-[3px] bg-[#1A1A1A]" />
          Disbursed
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="w-2.5 h-2.5 rounded-[3px] bg-[#C8B8A8]" />
          Recovered
        </div>
      </div>
    </div>
  );
}
