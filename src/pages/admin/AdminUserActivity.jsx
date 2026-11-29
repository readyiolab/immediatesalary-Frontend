import { useState, useMemo } from 'react';
import { adminAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PageLoader } from '@/components/ui/PageLoader';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { SearchInput } from '@/components/ui/SearchInput';
import { 
  Activity, 
  LogIn, 
  Globe, 
  Clock, 
  Database, 
  ChevronLeft, 
  ChevronRight,
  Filter
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSearch } from '@/hooks/useSearch';

export default function AdminUserActivity() {
  const [activityType, setActivityType] = useState('all');
  const [page, setPage] = useState(1);
  const [selectedLog, setSelectedLog] = useState(null);

  const {
    results,
    loading,
    error,
    searchTerm,
    setSearchTerm,
    refresh
  } = useSearch(
    (query, signal) => {
        const params = {
            page,
            limit: 20,
            activityType: activityType === 'all' ? undefined : activityType,
            search: query || undefined
        };
        return adminAPI.getUserActivity(params, { signal });
    },
    { delay: 500, useCache: true, dependencies: [page, activityType] }
  );

  const logs = results?.data?.logs || [];
  const stats = results?.data?.stats || {};
  const pagination = results?.data?.pagination || {};


  const getActivityBadge = (type) => {
    const map = {
      login: { color: 'bg-green-100 text-green-700 border-green-200', icon: LogIn },
      api_call: { color: 'bg-blue-100 text-blue-700 border-blue-200', icon: Database },
      failed_login: { color: 'bg-red-100 text-red-700 border-red-200', icon: Activity },
      logout: { color: 'bg-gray-100 text-gray-700 border-gray-200', icon: Activity },
    };
    const config = map[type] || { color: 'bg-gray-100 text-gray-700 border-gray-200', icon: Activity };
    const Icon = config.icon;

    return (
      <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${config.color}`}>
        <Icon className="w-3 h-3" />
        {type.replace('_', ' ').toUpperCase()}
      </div>
    );
  };

  const getStatusBadge = (code) => {
    if (!code) return null;
    let color = 'bg-gray-100 text-gray-700';
    if (code >= 200 && code < 300) color = 'bg-green-100 text-green-700';
    else if (code >= 400) color = 'bg-red-100 text-red-700';
    
    return <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${color}`}>{code}</span>;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">User Activity Tracking</h1>
        <p className="mt-2 text-gray-500 text-lg">Detailed monitor for user logins, API calls, and location-based activity.</p>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Logs', value: stats.total_logs || 0, icon: Activity, color: 'blue' },
          { label: 'Total Logins', value: stats.total_logins || 0, icon: LogIn, color: 'green' },
          { label: 'API Calls', value: stats.total_api_calls || 0, icon: Database, color: 'purple' },
          { label: 'Activity Today', value: stats.activity_today || 0, icon: Clock, color: 'orange' },
        ].map((item, i) => (
          <div key={i} className="bg-white p-4 rounded-lg border border-gray-100 shadow-sm flex items-center gap-4">
            <div className={`w-12 h-12 rounded-lg bg-${item.color}-50 flex items-center justify-center`}>
              <item.icon className={`w-6 h-6 text-${item.color}-600`} />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">{item.label}</p>
              <p className="text-2xl font-bold text-gray-900">{item.value.toLocaleString()}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content */}
      <div className="bg-white rounded-lg border border-gray-100 shadow-sm overflow-hidden">
        {/* Filters */}
        <div className="p-4 border-b border-gray-50 bg-gray-50/30">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <SearchInput
                placeholder="Search user, mobile or IP..."
                value={searchTerm}
                onChange={setSearchTerm}
                loading={loading}
                containerClassName="lg:w-80"
              />
            </div>

            <div className="flex items-center gap-4">
               <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-gray-500 whitespace-nowrap"><Filter size={14} className="inline mr-1" /> Type:</span>
                  <select
                    value={activityType}
                    onChange={(e) => setActivityType(e.target.value)}
                    className="w-[180px] h-11 rounded-lg border border-gray-200 bg-white px-3 text-sm"
                  >
                    <option value="all">All Activities</option>
                    <option value="login">Logins Only</option>
                    <option value="api_call">API Calls Only</option>
                    <option value="failed_login">Failed Logins</option>
                  </select>
               </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="p-4 mx-6 mt-4">
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          </div>
        )}

        {/* Table */}
        <div className="min-h-[400px]">
          {loading ? (
             <PageLoader text="Fetching logs..." minHeight="min-h-[400px]" />
          ) : logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                  <Activity className="h-10 w-10 text-gray-300" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-1">No logs found</h3>
              <p className="text-gray-500 max-w-xl mx-auto">We couldn't find any activity matching your current filters. Try relaxing your search.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-white hover:bg-slate-50">
                    <TableHead className="text-[11px] font-black text-slate-500 uppercase tracking-widest pl-6 py-4">User</TableHead>
                    <TableHead className="text-[11px] font-black text-slate-500 uppercase tracking-widest py-4">Activity</TableHead>
                    <TableHead className="text-[11px] font-black text-slate-500 uppercase tracking-widest py-4">Resource / Endpoint</TableHead>
                    <TableHead className="text-[11px] font-black text-slate-500 uppercase tracking-widest py-4">IP Address</TableHead>
                    <TableHead className="text-[11px] font-black text-slate-500 uppercase tracking-widest py-4">Time</TableHead>
                    <TableHead className="text-[11px] font-black text-slate-500 uppercase tracking-widest pr-6 text-right py-4">Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={log.id} className="hover:bg-slate-50 transition-colors border-b border-slate-200">
                      <TableCell className="pl-6">
                        <div className="flex items-center gap-3">
                           <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs">
                              {log.full_name?.charAt(0) || 'U'}
                           </div>
                           <div>
                              <p className="font-bold text-gray-900 text-sm">{log.full_name || 'Anonymous User'}</p>
                              <p className="text-xs text-gray-500">{log.mobile || '-'}</p>
                           </div>
                        </div>
                      </TableCell>
                      <TableCell>{getActivityBadge(log.activity_type)}</TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                           <div className="flex items-center gap-2">
                              {log.method && <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-gray-100 text-gray-500">{log.method}</span>}
                              <code className="text-xs text-blue-600 font-mono max-w-[200px] truncate" title={log.endpoint}>
                                 {log.endpoint || '-'}
                              </code>
                           </div>
                           {log.status_code && (
                              <div className="flex items-center gap-2">
                                 {getStatusBadge(log.status_code)}
                                 {log.response_time && <span className="text-[10px] text-gray-400 font-medium">{log.response_time}ms</span>}
                              </div>
                           )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                           <Globe size={14} className="text-gray-400" />
                           <span className="font-mono">{log.ip_address}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                           <Clock size={14} className="text-gray-400" />
                           <p className="whitespace-nowrap font-medium text-xs">{formatDate(log.created_at)}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-right pr-6">
                         <Button variant="ghost" size="sm" className="text-xs font-bold text-blue-600 hover:bg-blue-50 rounded-lg" onClick={() => setSelectedLog(log)}>
                           View
                         </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-gray-50 flex items-center justify-between">
            <p className="text-sm font-medium text-gray-600">
               Showing Page <span className="font-bold text-gray-900">{pagination.currentPage}</span> of <span className="font-bold text-gray-900">{pagination.totalPages}</span> ({pagination.totalItems} records)
            </p>
            <div className="flex items-center gap-2">
               <Button 
                variant="outline" 
                size="sm" 
                disabled={page <= 1} 
                onClick={() => setPage(page - 1)}
                className="rounded-lg h-10 w-10 p-0 border-gray-200"
               >
                  <ChevronLeft size={16} />
               </Button>
               <Button 
                variant="outline" 
                size="sm" 
                disabled={page >= pagination.totalPages} 
                onClick={() => setPage(page + 1)}
                className="rounded-lg h-10 w-10 p-0 border-gray-200"
               >
                  <ChevronRight size={16} />
               </Button>
            </div>
        </div>
      </div>

      {/* Details Modal */}
      <Dialog open={!!selectedLog} onOpenChange={(open) => !open && setSelectedLog(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-2xl">
              <Activity className="text-blue-600" />
              Activity Details
            </DialogTitle>
          </DialogHeader>
          
          {selectedLog && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div className="space-y-4">
                <div className="p-4 bg-gray-50 rounded-lg border border-gray-100">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">User Information</p>
                  <p className="font-bold text-gray-900">{selectedLog.full_name || 'Anonymous User'}</p>
                  <p className="text-sm font-medium text-gray-600">{selectedLog.mobile || 'No mobile linked'}</p>
                  <p className="text-xs text-gray-400 mt-1">User ID: {selectedLog.user_id}</p>
                </div>

                <div className="p-4 bg-gray-50 rounded-lg border border-gray-100">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Request Info</p>
                  <div className="flex items-center gap-2 mb-1">
                    {selectedLog.method && <Badge variant="secondary" className="text-[10px] uppercase">{selectedLog.method}</Badge>}
                    <span className="font-bold text-sm">{getActivityBadge(selectedLog.activity_type)}</span>
                  </div>
                  <code className="text-xs text-blue-600 font-mono break-all">{selectedLog.endpoint || '-'}</code>
                </div>
              </div>

              <div className="space-y-4">
                <div className="p-4 bg-gray-50 rounded-lg border border-gray-100">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Technical Details</p>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Status Code:</span>
                      <span className="font-bold">{getStatusBadge(selectedLog.status_code) || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Response Time:</span>
                      <span className="font-bold text-gray-900">{selectedLog.response_time ? `${selectedLog.response_time}ms` : 'N/A'}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">IP Address:</span>
                      <span className="font-bold font-mono text-gray-900">{selectedLog.ip_address}</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-gray-50 rounded-lg border border-gray-100">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Timestamp</p>
                  <div className="flex items-center gap-2 text-sm text-gray-900 font-bold">
                    <Clock size={16} className="text-gray-400" />
                    {formatDate(selectedLog.created_at)}
                  </div>
                </div>
              </div>

              <div className="md:col-span-2 p-4 bg-gray-50 rounded-lg border border-gray-100 uppercase tracking-tight overflow-hidden">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">User Agent</p>
                <div className="p-3 bg-white rounded-lg border border-gray-200 text-[11px] font-mono text-gray-600 break-all leading-relaxed">
                  {selectedLog.user_agent || 'Unknown'}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
