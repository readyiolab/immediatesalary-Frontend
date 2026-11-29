import React from 'react';
import { FileText, Scale } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';

export default function QuickActions({ admin }) {
  const navigate = useNavigate();

  const actions = [
    {
      title: 'All loan applications',
      icon: FileText,
      path: '/admin/applications',
      roles: ['super_admin', 'org_admin', 'credit_manager', 'underwriter', 'telecaller', 'ops'],
      btn: 'border-indigo-200 bg-indigo-50/50 text-indigo-800 hover:bg-indigo-100',
      iconColor: 'text-indigo-600',
    },
    {
      title: 'Loan rules & policy',
      icon: Scale,
      path: '/admin/bre',
      roles: ['super_admin', 'org_admin', 'credit_manager', 'underwriter'],
      btn: 'border-emerald-200 bg-emerald-50/50 text-emerald-800 hover:bg-emerald-100',
      iconColor: 'text-emerald-600',
    },
  ];

  const allowedActions = actions.filter((action) => action.roles.includes(admin?.role));
  if (allowedActions.length === 0) return null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-5 py-4">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
        <p className="text-sm font-semibold text-slate-900 shrink-0">Quick actions</p>
        <div className="hidden sm:block h-5 w-px bg-slate-200 shrink-0" />
        <div className="flex flex-wrap items-center gap-2 flex-1">
          {allowedActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.path}
                type="button"
                onClick={() => navigate(action.path)}
                className={cn(
                  'inline-flex items-center gap-2 h-9 px-3.5 rounded-lg border text-sm font-medium transition-colors cursor-pointer',
                  action.btn
                )}
              >
                <Icon className={cn('w-3.5 h-3.5', action.iconColor)} />
                <span>{action.title}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
