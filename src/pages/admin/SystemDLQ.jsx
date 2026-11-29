import React, { useState, useEffect, useCallback } from 'react';
import { ServerCrash, RotateCcw, Trash2, Eye, X, CheckCircle2, AlertTriangle, Clock } from 'lucide-react';
import { adminAPI } from '@/lib/api/admin';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { PageLoader } from '@/components/ui/PageLoader';

export default function SystemDLQ() {
  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20 });
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);
  const [retrying, setRetrying] = useState(null);
  const [filter, setFilter] = useState('all');

  const jobTypes = [...new Set(jobs.map(j => j.job_type))].filter(Boolean);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getDLQ({ 
        page: pagination.page, 
        jobType: filter !== 'all' ? filter : '' 
      });
      if (res?.success) {
        setJobs(res.data.jobs || []);
        setPagination(prev => ({ ...prev, total: res.data.pagination.total }));
      }
    } catch (err) {
      console.error('[DLQ] Fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [filter, pagination.page]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const stats = {
    total: pagination.total,
    sms: jobs.filter(j => j.job_type === 'sms').length, // This is local only, but fine for current view
    email: jobs.filter(j => j.job_type === 'email').length,
    webhook: jobs.filter(j => j.job_type === 'webhook').length,
  };

  const handleRetry = async (jobId) => {
    setRetrying(jobId);
    try {
      const res = await adminAPI.retryDLQ(jobId);
      if (res?.success) {
        fetchJobs(); // Refresh list
      }
    } catch (err) {
      console.error('Retry error:', err);
    } finally {
      setRetrying(null);
    }
  };

  const handlePurge = async (jobId) => {
    if (!window.confirm('Are you sure you want to purge this failure?')) return;
    try {
      const res = await adminAPI.purgeDLQ(jobId);
      if (res?.success) {
        fetchJobs();
      }
    } catch (err) {
      console.error('Purge error:', err);
    }
  };

  const handleBulkRetry = async () => {
    // Backend would need a bulk handler, but we can iterate or just provide a simple mock for now
    alert('Bulk retry feature is being prepared.');
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-lg shadow-sm border border-red-100">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-red-600 rounded-lg shadow-lg shadow-red-100">
            <ServerCrash className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-red-900 tracking-tight">Dead Letter Queue (DLQ)</h1>
            <p className="text-sm text-red-500 font-medium">Failed job interventions — manual replay for SMS/Email/Webhook failures</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button disabled={jobs.length === 0 || loading} onClick={handleBulkRetry} className="bg-red-600 hover:bg-red-700 text-white rounded-lg px-4 flex items-center gap-2 text-xs">
            <RotateCcw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
            {loading ? 'Retrying All...' : 'Retry All'}
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Failed', value: stats.total, color: 'bg-red-50 border-red-200 text-red-700', icon: AlertTriangle },
          { label: 'SMS Failures', value: stats.sms, color: 'bg-amber-50 border-amber-200 text-amber-700', icon: Clock },
          { label: 'Email Failures', value: stats.email, color: 'bg-orange-50 border-orange-200 text-orange-700', icon: Clock },
          { label: 'Webhook Failures', value: stats.webhook, color: 'bg-purple-50 border-purple-200 text-purple-700', icon: Clock },
        ].map(s => {
          const Icon = s.icon;
          return (
            <div key={s.label} className={`${s.color} border rounded-lg p-4`}>
              <div className="flex items-center justify-between">
                <p className="text-3xl font-black">{s.value}</p>
                <Icon className="w-5 h-5 opacity-40" />
              </div>
              <p className="text-[10px] uppercase tracking-widest font-medium mt-1 opacity-70">{s.label}</p>
            </div>
          );
        })}
      </div>

      {/* Filter tabs */}
      {jobTypes.length > 0 && (
        <div className="flex items-center gap-2 bg-white p-2 rounded-lg border border-slate-100 shadow-sm w-fit">
          <button onClick={() => setFilter('all')} className={cn("px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all", filter === 'all' ? 'bg-slate-900 text-white' : 'text-slate-400 hover:bg-slate-50')}>
            All
          </button>
          {jobTypes.map(t => (
            <button key={t} onClick={() => setFilter(t)} className={cn("px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all", filter === t ? 'bg-red-600 text-white' : 'text-slate-400 hover:bg-slate-50')}>
              {t}
            </button>
          ))}
        </div>
      )}

      {/* Table */}
      <div className="rounded-md border border-slate-200 bg-white overflow-hidden">
        {loading ? (
          <PageLoader text="Scanning Dead Letter Queue..." minHeight="min-h-[400px]" />
        ) : jobs.length === 0 ? (
          <div className="p-16 text-center">
            <div className="w-16 h-16 mx-auto bg-emerald-50 rounded-full flex items-center justify-center mb-4">
              <CheckCircle2 className="w-8 h-8 text-emerald-500" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-1">Queue is Clean</h3>
            <p className="text-sm text-slate-400 max-w-sm mx-auto">No failed jobs in the Dead Letter Queue. All SMS, Email, and Webhook deliveries are operating normally.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-white border-b border-slate-200">
                  <th className="px-5 py-3.5 font-bold text-[10px] uppercase tracking-widest text-red-400">Job ID</th>
                  <th className="px-5 py-3.5 font-bold text-[10px] uppercase tracking-widest text-red-400">Type</th>
                  <th className="px-5 py-3.5 font-bold text-[10px] uppercase tracking-widest text-red-400">Failed At</th>
                  <th className="px-5 py-3.5 font-bold text-[10px] uppercase tracking-widest text-red-400">Error</th>
                  <th className="px-5 py-3.5 font-bold text-[10px] uppercase tracking-widest text-red-400">Retries</th>
                  <th className="px-5 py-3.5 font-bold text-[10px] uppercase tracking-widest text-red-400">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-slate-800">{job.id}</td>
                    <td className="px-5 py-3.5">
                      <span className={cn("px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider",
                        job.job_type === 'sms' ? 'bg-amber-100 text-amber-700' :
                        job.job_type === 'email' ? 'bg-orange-100 text-orange-700' :
                        job.job_type === 'webhook' ? 'bg-purple-100 text-purple-700' :
                        'bg-slate-100 text-slate-700'
                      )}>{job.job_type}</span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">{new Date(job.created_at).toLocaleString()}</td>
                    <td className="px-5 py-3.5 text-xs text-red-600 font-medium max-w-xs truncate">{job.error_message}</td>
                    <td className="px-5 py-3.5 text-xs font-bold text-slate-800">{job.retry_count || 0}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => setSelectedJob(job)} className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-500" title="View Payload">
                          <Eye className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleRetry(job.id)} disabled={retrying === job.id} className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-600" title="Retry">
                          <RotateCcw className={cn("w-4 h-4", retrying === job.id && "animate-spin")} />
                        </button>
                        <button onClick={() => handlePurge(job.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500" title="Purge">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Job Detail Modal */}
      {selectedJob && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setSelectedJob(null)}>
          <div className="bg-white rounded-lg shadow-2xl w-full max-w-lg animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h3 className="text-lg font-bold text-slate-900">Job Details — {selectedJob.id}</h3>
              <button onClick={() => setSelectedJob(null)} className="p-1.5 rounded-lg hover:bg-slate-100"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div><span className="text-slate-400 uppercase tracking-wider font-bold block text-[10px] mb-0.5">Type</span><span className="font-bold text-slate-700">{selectedJob.job_type}</span></div>
                <div><span className="text-slate-400 uppercase tracking-wider font-bold block text-[10px] mb-0.5">Retries</span><span className="font-bold text-slate-700">{selectedJob.retry_count}</span></div>
                <div><span className="text-slate-400 uppercase tracking-wider font-bold block text-[10px] mb-0.5">Failed At</span><span className="font-bold text-slate-700">{new Date(selectedJob.created_at).toLocaleString()}</span></div>
                <div><span className="text-slate-400 uppercase tracking-wider font-bold block text-[10px] mb-0.5">Status</span><span className="font-bold text-slate-700 uppercase">{selectedJob.status}</span></div>
              </div>
              <div>
                <span className="text-[10px] text-red-400 uppercase tracking-wider font-bold block mb-1">Error Message</span>
                <div className="bg-red-50 border border-red-100 rounded-lg p-3 text-xs text-red-800 font-mono overflow-y-auto max-h-32">{selectedJob.error_message}</div>
              </div>
              {selectedJob.payload && (
                <div>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold block mb-1">Payload</span>
                  <pre className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-[11px] text-slate-700 overflow-x-auto max-h-48">{JSON.stringify(selectedJob.payload, null, 2)}</pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
