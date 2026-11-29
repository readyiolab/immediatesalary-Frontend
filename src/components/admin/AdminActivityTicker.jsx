import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminAPI } from '@/lib/api';
import { formatDistanceToNow } from 'date-fns';
import {
  Activity,
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  ArrowRight,
  Shield,
  Edit,
  Plus,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const actionIcons = {
  create: { icon: Plus, color: 'text-green-600', bg: 'bg-green-50' },
  update: { icon: Edit, color: 'text-blue-600', bg: 'bg-blue-50' },
  status_change: { icon: Activity, color: 'text-amber-600', bg: 'bg-amber-50' },
  approve: { icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  reject: { icon: XCircle, color: 'text-red-600', bg: 'bg-red-50' },
  login: { icon: Shield, color: 'text-indigo-600', bg: 'bg-indigo-50' },
  default: { icon: Clock, color: 'text-slate-500', bg: 'bg-slate-100' },
};

function formatActionLabel(actionType) {
  if (!actionType) return 'System event';
  const raw = String(actionType);
  if (raw.includes('/') || raw.startsWith('POST') || raw.startsWith('GET')) {
    return raw.replace(/^POST\s+|^GET\s+|^PUT\s+|^DELETE\s+/i, '').trim();
  }
  return raw.replace(/_/g, ' ');
}

export default function AdminActivityTicker({ className, onViewAudit }) {
  const navigate = useNavigate();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initialTimer = setTimeout(fetchLogs, 350);
    const interval = setInterval(fetchLogs, 300000);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, []);

  const fetchLogs = async () => {
    try {
      const response = await adminAPI.getActivityLogs({ limit: 10 });
      if (response.status === 1) {
        setLogs(response.data.logs);
      }
    } catch (err) {
      console.error('Failed to fetch activity logs:', err);
    } finally {
      setLoading(false);
    }
  };

  const getLogIcon = (actionType) => {
    const type = String(actionType || '').toLowerCase();
    if (type.includes('create')) return actionIcons.create;
    if (type.includes('update') || type.includes('unlock')) return actionIcons.update;
    if (type.includes('status') || type.includes('assigned')) return actionIcons.status_change;
    if (type.includes('approve')) return actionIcons.approve;
    if (type.includes('reject')) return actionIcons.reject;
    if (type.includes('login') || type.includes('logout') || type.includes('auth')) return actionIcons.login;
    return actionIcons.default;
  };

  const handleViewAudit = () => {
    if (onViewAudit) onViewAudit();
    else navigate('/admin/audit');
  };

  return (
    <div
      className={cn(
        'flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-blue-600" />
          <h3 className="text-sm font-semibold text-slate-800">Live activity</h3>
        </div>
        <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-blue-700">
          Real-time
        </span>
      </div>

      <div className="flex-1 overflow-y-auto max-h-[min(420px,50vh)] px-3 py-2">
        {loading && logs.length === 0 ? (
          <div className="space-y-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex gap-2 animate-pulse">
                <div className="h-7 w-7 shrink-0 rounded bg-slate-100" />
                <div className="flex-1 space-y-1.5 py-0.5">
                  <div className="h-3 w-3/4 rounded bg-slate-100" />
                  <div className="h-2 w-1/2 rounded bg-slate-50" />
                </div>
              </div>
            ))}
          </div>
        ) : logs.length === 0 ? (
          <div className="py-6 text-center">
            <Clock className="mx-auto mb-2 h-8 w-8 text-slate-200" />
            <p className="text-xs text-slate-500">No recent activity</p>
          </div>
        ) : (
          <ul className="space-y-1">
            {logs.map((log) => {
              const iconConfig = getLogIcon(log.action_type);
              const Icon = iconConfig.icon;
              const label = formatActionLabel(log.action_type);

              return (
                <li
                  key={log.id}
                  className="flex gap-2 rounded-md px-1 py-1.5 hover:bg-slate-50/80"
                >
                  <div
                    className={cn(
                      'flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white',
                      iconConfig.bg,
                      iconConfig.color
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-xs font-semibold text-slate-900">
                        {log.admin_name || 'System'}
                      </p>
                      <time className="shrink-0 text-[10px] text-slate-400 whitespace-nowrap">
                        {formatDistanceToNow(new Date(log.created_at), { addSuffix: true })}
                      </time>
                    </div>
                    <p className="text-[11px] leading-snug text-slate-600 break-words line-clamp-2">
                      {label}
                    </p>
                    {log.target_id != null && log.target_id !== '' && (
                      <span className="mt-0.5 inline-flex items-center gap-1 rounded border border-slate-100 bg-slate-50 px-1 py-px text-[10px] text-slate-500">
                        <FileText className="h-2.5 w-2.5" />
                        ID {log.target_id}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="border-t border-slate-100 px-3 py-2">
        <button
          type="button"
          onClick={handleViewAudit}
          className="flex w-full items-center justify-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700"
        >
          View audit logs
          <ArrowRight className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
