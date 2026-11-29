import React, { useState, useMemo } from 'react';
import { adminAPI } from '@/lib/api/admin';
import { History, Filter, ChevronLeft, ChevronRight, Clock, User, Database } from 'lucide-react';
import { useSearch } from '@/hooks/useSearch';
import { SearchInput } from '@/components/ui/SearchInput';
import { cn } from '@/lib/utils';
import { PageLoader } from '@/components/ui/PageLoader';

const ACTION_COLORS = {
  create_case: 'bg-emerald-100 text-emerald-700',
  assign_case: 'bg-blue-100 text-blue-700',
  resolve_case: 'bg-purple-100 text-purple-700',
  add_case_comment: 'bg-amber-100 text-amber-700',
  update_loan_status: 'bg-indigo-100 text-indigo-700',
  login: 'bg-slate-100 text-slate-700',
  default: 'bg-gray-100 text-gray-600',
};

export default function AdminAuditLogs() {
  const [page, setPage] = useState(1);
  const [limit] = useState(30);
  const [filters, setFilters] = useState({ startDate: '', endDate: '' });
  const [expandedRow, setExpandedRow] = useState(null);

  const {
    results,
    loading,
    searchTerm: actionFilter,
    setSearchTerm: setActionFilter,
    refresh
  } = useSearch(
    (query, signal) => {
        const params = { page, limit };
        if (query) params.action = query;
        if (filters.startDate) params.startDate = filters.startDate;
        if (filters.endDate) params.endDate = filters.endDate;
        return adminAPI.getAuditLogs(params, { signal });
    },
    { delay: 500, useCache: true, dependencies: [page, filters] }
  );

  const logs = results?.logs || [];
  const total = results?.total || 0;


  const totalPages = Math.ceil(total / limit);

  const formatPayload = (json) => {
    if (!json) return null;
    try {
      const parsed = typeof json === 'string' ? JSON.parse(json) : json;
      return JSON.stringify(parsed, null, 2);
    } catch {
      return String(json);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-lg shadow-sm border border-gray-100">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-slate-800 rounded-lg shadow-lg shadow-slate-200">
            <History className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">System Audit Logs</h1>
            <p className="text-sm text-gray-500">Immutable trail of all admin modifications and system events</p>
          </div>
        </div>
        <div className="text-xs text-slate-400 bg-slate-50 px-4 py-2 rounded-lg border border-slate-100 font-medium">
          {total.toLocaleString()} total records
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 bg-white p-4 rounded-lg border border-gray-100 shadow-sm">
        <Filter className="w-4 h-4 text-slate-400" />
        <SearchInput
          placeholder="Filter by action..."
          value={actionFilter}
          onChange={(val) => { setActionFilter(val); setPage(1); }}
          loading={loading}
          containerClassName="w-48"
          inputClassName="h-9 text-xs"
        />
        <div className="flex items-center gap-1.5 text-[10px] text-slate-400 uppercase tracking-wider font-bold ml-2">
          <Clock className="w-3 h-3" /> From
        </div>
        <input type="date" value={filters.startDate} onChange={e => { setFilters(f => ({ ...f, startDate: e.target.value })); setPage(1); }} className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-200" />
        <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">To</span>
        <input type="date" value={filters.endDate} onChange={e => { setFilters(f => ({ ...f, endDate: e.target.value })); setPage(1); }} className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-200" />
      </div>

      {/* Table */}
      <div className="rounded-md border border-slate-200 bg-white overflow-hidden">
        {loading ? (
          <PageLoader text="Loading audit logs..." minHeight="min-h-[400px]" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-white border-b border-slate-200">
                  <th className="px-5 py-3.5 font-bold text-[10px] uppercase tracking-widest text-slate-500">Timestamp</th>
                  <th className="px-5 py-3.5 font-bold text-[10px] uppercase tracking-widest text-slate-500">Admin</th>
                  <th className="px-5 py-3.5 font-bold text-[10px] uppercase tracking-widest text-slate-500">Action</th>
                  <th className="px-5 py-3.5 font-bold text-[10px] uppercase tracking-widest text-slate-500">Target</th>
                  <th className="px-5 py-3.5 font-bold text-[10px] uppercase tracking-widest text-slate-500">IP</th>
                  <th className="px-5 py-3.5 font-bold text-[10px] uppercase tracking-widest text-slate-500">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {logs.length === 0 ? (
                  <tr><td colSpan="6" className="px-5 py-16 text-center text-slate-500">No audit logs found.</td></tr>
                ) : logs.map((log, idx) => {
                  const actionColor = ACTION_COLORS[log.action] || ACTION_COLORS.default;
                  return (
                    <React.Fragment key={log.id || idx}>
                      <tr className="hover:bg-slate-50 transition-colors cursor-pointer" onClick={() => setExpandedRow(expandedRow === idx ? null : idx)}>
                        <td className="px-5 py-3.5">
                          <div className="text-xs font-medium text-slate-700">{new Date(log.created_at).toLocaleDateString()}</div>
                          <div className="text-[10px] text-slate-400">{new Date(log.created_at).toLocaleTimeString()}</div>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center">
                              <User className="w-3 h-3 text-slate-500" />
                            </div>
                            <span className="text-xs font-semibold text-slate-700">{log.admin_name || `Admin #${log.admin_id}`}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${actionColor}`}>
                            {(log.action || '').replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-1.5 text-xs text-slate-600">
                            <Database className="w-3 h-3 text-slate-400" />
                            {log.target_table ? `${log.target_table} #${log.target_id}` : '—'}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-500 font-mono">{log.ip_address || '—'}</td>
                        <td className="px-5 py-3.5 text-xs text-blue-500 font-medium">{(log.new_data || log.old_data) ? '▼ View' : '—'}</td>
                      </tr>
                      {expandedRow === idx && (log.new_data || log.old_data) && (
                        <tr>
                          <td colSpan="6" className="bg-slate-50 px-6 py-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {log.old_data && (
                                <div>
                                  <p className="text-[10px] font-bold uppercase tracking-widest text-red-500 mb-1">Before</p>
                                  <pre className="text-[11px] bg-red-50 border border-red-100 rounded-lg p-3 overflow-x-auto max-h-40 text-red-800">{formatPayload(log.old_data)}</pre>
                                </div>
                              )}
                              {log.new_data && (
                                <div>
                                  <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-500 mb-1">After</p>
                                  <pre className="text-[11px] bg-emerald-50 border border-emerald-100 rounded-lg p-3 overflow-x-auto max-h-40 text-emerald-800">{formatPayload(log.new_data)}</pre>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100">
            <span className="text-xs text-slate-400">Page {page} of {totalPages}</span>
            <div className="flex items-center gap-1.5">
              <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
