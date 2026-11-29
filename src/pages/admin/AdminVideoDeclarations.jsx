import { useState, useCallback } from 'react';
import { adminAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Spinner } from '@/components/ui/spinner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Video, RefreshCw, Eye, Phone, CalendarDays } from 'lucide-react';
import ApplicationDetailSheet from '@/components/admin/ApplicationDetailSheet.jsx';
import { useSearch } from '@/hooks/useSearch';
import { SearchInput } from '@/components/ui/SearchInput';
import { PageLoader } from '@/components/ui/PageLoader';

function StatusBadge({ status }) {
  const styles = {
    submitted: 'bg-amber-100 text-amber-900',
    verified: 'bg-emerald-100 text-emerald-900',
    rejected: 'bg-rose-100 text-rose-900',
  };

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status] || 'bg-slate-100 text-slate-700'}`}>
      {status || 'unknown'}
    </span>
  );
}

export default function AdminVideoDeclarations() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortMode, setSortMode] = useState('latest');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [selectedApplicationId, setSelectedApplicationId] = useState(null);
  const [showApplicationSheet, setShowApplicationSheet] = useState(false);

  const fetchFn = useCallback((query, signal) => {
      return adminAPI.getVideoDeclarations({
          status: statusFilter === 'all' ? 'all' : statusFilter,
          search: query || '',
          page,
          limit: pageSize,
          sort: sortMode,
      }, { signal });
  }, [statusFilter, page, pageSize, sortMode]);

  const {
    results,
    loading,
    error,
    searchTerm: search,
    setSearchTerm: setSearchRaw,
    refresh
  } = useSearch(fetchFn, { delay: 500, useCache: true, dependencies: [statusFilter, page, pageSize, sortMode] });

  const setSearch = (value) => {
    setPage(1);
    setSearchRaw(value);
  };

  const declarations = results?.data?.declarations || [];
  const summary = results?.data?.summary || { total: 0, submitted: 0, verified: 0, rejected: 0 };
  const pagination = results?.data?.pagination || { page: 1, limit: pageSize, total: 0, totalPages: 1 };
  const totalRecords = Number(pagination.total) || 0;
  const totalPages = Math.max(1, Number(pagination.totalPages) || 1);
  const rangeStart = totalRecords === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = Math.min(page * pageSize, totalRecords);

  const applyStatus = (next) => {
    setStatusFilter(next);
    setPage(1);
  };


  const openApplicationSheet = (applicationId) => {
    setSelectedApplicationId(applicationId);
    setShowApplicationSheet(true);
  };

  return (
    <>
      <div className="space-y-4 animate-in fade-in duration-300">
        <div className="rounded-lg border border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(251,191,36,0.16),_transparent_30%),linear-gradient(135deg,#ffffff_0%,#fffaf0_40%,#f8fafc_100%)] p-4 shadow-sm">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="rounded-lg bg-slate-950 p-3 text-white">
                <Video className="h-5 w-5" />
              </div>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Video Declaration Desk</div>
                <div className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">Customer video declarations</div>
                <div className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
                  Review all customer video declarations in one place. This list is arranged for operations teams and can be sorted A to Z by customer name.
                </div>
              </div>
            </div>
            <Button variant="outline" onClick={refresh} disabled={loading}>
              <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { key: 'all', label: 'Total Records', value: summary.total },
            { key: 'submitted', label: 'Submitted', value: summary.submitted },
            { key: 'verified', label: 'Verified', value: summary.verified },
            { key: 'rejected', label: 'Rejected', value: summary.rejected },
          ].map((card) => (
            <button
              key={card.key}
              type="button"
              onClick={() => applyStatus(card.key)}
              className={`rounded-lg border bg-white p-4 text-left transition-colors ${
                statusFilter === card.key ? 'border-slate-900 ring-1 ring-slate-900' : 'border-slate-200 hover:border-slate-400'
              }`}
            >
              <div className="text-xs uppercase tracking-wide text-slate-500">{card.label}</div>
              {loading && !results ? (
                <div className="h-8 w-12 bg-slate-100 animate-pulse rounded-md mt-2"></div>
              ) : (
                <div className="mt-2 text-2xl font-semibold text-slate-950">{card.value}</div>
              )}
            </button>
          ))}
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_200px_220px]">
            <div className="relative">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Search by customer name, mobile, email, or application number"
                loading={loading}
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => applyStatus(e.target.value)}
              className="w-full h-10 rounded-md border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="all">All statuses</option>
              <option value="submitted">Submitted</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
            </select>
            <select
              value={sortMode}
              onChange={(e) => {
                setSortMode(e.target.value);
                setPage(1);
              }}
              className="w-full h-10 rounded-md border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="name_asc">Name A to Z</option>
              <option value="name_desc">Name Z to A</option>
              <option value="latest">Latest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="max-h-[640px] overflow-auto">
          {loading ? (
            <PageLoader text="Loading video declarations..." minHeight="min-h-[320px]" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Application</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Uploaded</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {declarations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-28 text-center text-slate-500">
                      No video declarations found.
                    </TableCell>
                  </TableRow>
                ) : (
                  declarations.map((item) => (
                    <TableRow key={item.id} className="hover:bg-slate-50">
                      <TableCell>
                        <div className="font-medium text-slate-950">{item.full_name || 'Unknown customer'}</div>
                        <div className="text-xs text-slate-500">{item.personal_email || item.email || '-'}</div>
                      </TableCell>
                      <TableCell>
                        <div className="inline-flex items-center gap-2 text-sm text-slate-700">
                          <Phone className="h-4 w-4 text-slate-400" />
                          {item.mobile || '-'}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-slate-900">{item.application_number || '-'}</div>
                        <div className="text-xs text-slate-500">{item.application_status || '-'}</div>
                      </TableCell>
                      <TableCell><StatusBadge status={item.status} /></TableCell>
                      <TableCell>
                        <div className="inline-flex items-center gap-2 text-sm text-slate-700">
                          <CalendarDays className="h-4 w-4 text-slate-400" />
                          {item.uploaded_at ? new Date(item.uploaded_at).toLocaleString() : '-'}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {(item.video_display_url || item.video_url) && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-blue-600 hover:text-blue-700 bg-blue-50/50"
                              onClick={() => window.open(item.video_display_url || item.video_url, '_blank')}
                            >
                              <Video className="mr-2 h-4 w-4" />
                              Watch
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openApplicationSheet(item.loan_application_id)}
                          >
                            <Eye className="mr-2 h-4 w-4" />
                            View case
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
          </div>
          <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-600">
              Showing {rangeStart}–{rangeEnd} of {totalRecords}
            </p>
            <div className="flex items-center gap-2">
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="h-9 rounded-md border border-slate-200 bg-white px-2 text-sm"
              >
                <option value={25}>25 / page</option>
                <option value={50}>50 / page</option>
              </select>
              <Button variant="outline" size="sm" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                Previous
              </Button>
              <span className="text-sm text-slate-700 tabular-nums">{page} / {totalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= totalPages || loading} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          </div>
        </div>
      </div>

      <ApplicationDetailSheet
        applicationId={selectedApplicationId}
        isOpen={showApplicationSheet}
        onClose={() => {
          setShowApplicationSheet(false);
          setSelectedApplicationId(null);
        }}
        onUpdate={refresh}
      />
    </>
  );
}
