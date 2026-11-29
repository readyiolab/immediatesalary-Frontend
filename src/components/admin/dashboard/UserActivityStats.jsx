import React from 'react';
import { Users, UserCheck, ShieldCheck, UserCog } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function UserActivityStats({ users, loading = false }) {
  const metrics = [
    {
      title: 'Total enrolled',
      value: users?.total ?? 0,
      subtitle: 'Registered customers',
      icon: Users,
      tile: 'bg-blue-50/70 border-blue-100',
      iconBg: 'bg-blue-600 text-white',
      titleColor: 'text-blue-700',
    },
    {
      title: 'Active borrowers',
      value: users?.active ?? 0,
      subtitle: 'Customers with active accounts',
      icon: UserCheck,
      tile: 'bg-emerald-50/70 border-emerald-100',
      iconBg: 'bg-emerald-600 text-white',
      titleColor: 'text-emerald-700',
    },
    {
      title: 'Eligible for loan',
      value: users?.eligible ?? 0,
      subtitle: 'Passed credit check',
      icon: ShieldCheck,
      tile: 'bg-indigo-50/70 border-indigo-100',
      iconBg: 'bg-indigo-600 text-white',
      titleColor: 'text-indigo-700',
    },
    {
      title: 'Currently applying',
      value: users?.inProgress ?? 0,
      subtitle: 'Applications in progress',
      icon: UserCog,
      tile: 'bg-amber-50/70 border-amber-100',
      iconBg: 'bg-amber-500 text-white',
      titleColor: 'text-amber-700',
    },
  ];

  return (
    <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <h3 className="text-sm font-semibold text-slate-900">Customer summary</h3>
        </div>
        <span className="text-xs font-medium px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
          Overview
        </span>
      </div>

      <div className="p-5">
        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded-lg bg-slate-50 border border-slate-100" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {metrics.map((m) => {
              const Icon = m.icon;
              return (
                <div
                  key={m.title}
                  className={cn(
                    'p-4 rounded-lg border flex flex-col justify-between min-h-[6.5rem]',
                    m.tile
                  )}
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className={cn('text-sm font-medium', m.titleColor)}>{m.title}</span>
                    <div className={cn('w-7 h-7 rounded-md flex items-center justify-center shrink-0', m.iconBg)}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div>
                    <p className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
                      {m.value}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 truncate">{m.subtitle}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
