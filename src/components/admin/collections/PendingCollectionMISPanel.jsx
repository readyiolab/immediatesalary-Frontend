import { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { collectionAPI } from '@/lib/api/collection';
import { downloadBlob, filenameFromContentDisposition } from '@/utils/downloadBlob';
import CollectionSection from '@/components/admin/collections/shared/CollectionSection';

function monthBounds() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const fmt = (d) => d.toISOString().slice(0, 10);
  return { startDate: fmt(start), endDate: fmt(end) };
}

const labelClass = 'text-[11px] font-medium text-[#64748B]';
const controlClass =
  'mt-1.5 w-full h-9 px-3 rounded-lg border border-[#E2E8F0] text-xs bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/30';

export default function PendingCollectionMISPanel({
  defaultStartDate,
  defaultEndDate,
  compact = false,
  onDownloaded,
}) {
  const defaults = useMemo(() => monthBounds(), []);
  const [startDate, setStartDate] = useState(defaultStartDate || defaults.startDate);
  const [endDate, setEndDate] = useState(defaultEndDate || defaults.endDate);
  const [status, setStatus] = useState('all');
  const [format, setFormat] = useState('csv');
  const [search, setSearch] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const [lastCount, setLastCount] = useState(null);

  const runExport = async (params, fallbackName) => {
    setDownloading(true);
    setError('');
    try {
      const response = await collectionAPI.exportPendingCollectionMIS(params);

      const blob =
        response?.data instanceof Blob
          ? response.data
          : response instanceof Blob
            ? response
            : new Blob([response?.data || response]);
      const header =
        response?.headers?.['content-disposition'] || response?.headers?.['Content-Disposition'];
      const fileName = filenameFromContentDisposition(header, fallbackName);
      const mime =
        params.format === 'xlsx'
          ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          : 'text/csv';
      downloadBlob(blob, fileName, mime);
      setLastCount(null);
      onDownloaded?.();
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        (typeof err?.response?.data === 'string' ? err.response.data : null) ||
        err.message ||
        'Download failed';
      if (err?.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const parsed = JSON.parse(text);
          setError(parsed.message || msg);
        } catch {
          setError(msg);
        }
      } else {
        setError(typeof msg === 'string' ? msg : 'Download failed');
      }
    } finally {
      setDownloading(false);
    }
  };

  const handleDownload = async () => {
    const isDueNotOverdue = status === 'due_not_overdue';
    await runExport(
      {
        startDate,
        endDate,
        status,
        format: isDueNotOverdue ? 'xlsx' : format,
        search: search.trim() || undefined,
        ...(isDueNotOverdue ? { columns: 'due_not_overdue', asOfToday: '0' } : {}),
      },
      isDueNotOverdue
        ? `LMS_Due_Not_Overdue_${new Date().toISOString().slice(0, 10)}.xlsx`
        : `Pending_Collection_MIS_${startDate}_${endDate}.${format === 'xlsx' ? 'xlsx' : 'csv'}`
    );
  };

  const handleDownloadAsOfToday = async () => {
    setStatus('due_not_overdue');
    setFormat('xlsx');
    const today = new Date().toISOString().slice(0, 10);
    await runExport(
      {
        status: 'due_not_overdue',
        format: 'xlsx',
        asOfToday: '1',
        columns: 'due_not_overdue',
        search: search.trim() || undefined,
      },
      `LMS_Due_Not_Overdue_${today}.xlsx`
    );
  };

  const handleStatusChange = (value) => {
    setStatus(value);
    if (value === 'due_not_overdue') {
      setFormat('xlsx');
    }
  };

  const actions = (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={handleDownloadAsOfToday}
        disabled={downloading}
        className="h-9 px-3 rounded-lg gap-2 border-[#E2E8F0]"
      >
        <Download className="w-3.5 h-3.5" />
        {downloading ? 'Preparing…' : 'Download as of Today'}
      </Button>
      <Button
        type="button"
        size="sm"
        onClick={handleDownload}
        disabled={downloading || !startDate || !endDate}
        className="h-9 px-4 rounded-lg gap-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white"
      >
        <Download className="w-3.5 h-3.5" />
        {downloading ? 'Preparing…' : 'Download'}
      </Button>
    </div>
  );

  return (
    <CollectionSection
      title="Pending Collection MIS"
      subtitle="Due-date filtered · One row per loan account."
      icon={FileSpreadsheet}
      actions={actions}
      className={compact ? '' : ''}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 xl:grid-cols-5 gap-4">
        <div>
          <label className={labelClass}>From (Due Date)</label>
          <Input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className={controlClass}
          />
        </div>
        <div>
          <label className={labelClass}>To (Due Date)</label>
          <Input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className={controlClass}
          />
        </div>
        <div>
          <label className={labelClass}>Status</label>
          <select
            value={status}
            onChange={(e) => handleStatusChange(e.target.value)}
            className={controlClass}
          >
            <option value="all">All Pending</option>
            <option value="overdue">Overdue</option>
            <option value="due_today">Due today</option>
            <option value="upcoming">Upcoming</option>
            <option value="due_not_overdue">Due (not overdue)</option>
            <option value="partial">Partial</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Format</label>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            className={controlClass}
            disabled={status === 'due_not_overdue'}
          >
            <option value="csv">CSV</option>
            <option value="xlsx">Excel (XLSX)</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Search</label>
          <div className="relative mt-1.5">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#94A3B8]" />
            <Input
              placeholder="LAN / Name / Mobile"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 pl-8 text-xs rounded-lg border-[#E2E8F0]"
            />
          </div>
        </div>
      </div>

      {error && (
        <p className="mt-3 text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
          {error}
        </p>
      )}
      {lastCount != null && (
        <p className="mt-2 text-[11px] text-[#64748B]">{lastCount} rows exported</p>
      )}
    </CollectionSection>
  );
}
