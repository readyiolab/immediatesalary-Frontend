import { useMemo, useState } from 'react';
import { Download, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { collectionAPI } from '@/lib/api/collection';
import { downloadBlob, filenameFromContentDisposition } from '@/utils/downloadBlob';
import CollectionSection from '@/components/admin/collections/shared/CollectionSection';
import { collectionUi } from '@/components/admin/collections/shared/collectionUi';
import { cn } from '@/lib/utils';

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

export default function CollectorProductivityMISPanel() {
  const defaults = useMemo(() => monthBounds(), []);
  const [startDate, setStartDate] = useState(defaults.startDate);
  const [endDate, setEndDate] = useState(defaults.endDate);
  const [format, setFormat] = useState('csv');
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');

  const handleDownload = async () => {
    setDownloading(true);
    setError('');
    try {
      const response = await collectionAPI.exportCollectorProductivity({
        startDate,
        endDate,
        format,
      });
      const blob =
        response?.data instanceof Blob
          ? response.data
          : response instanceof Blob
            ? response
            : new Blob([response?.data || response]);
      const header =
        response?.headers?.['content-disposition'] || response?.headers?.['Content-Disposition'];
      const fallback = `Collector_Productivity_${startDate}_${endDate}.${format === 'xlsx' ? 'xlsx' : 'csv'}`;
      downloadBlob(blob, filenameFromContentDisposition(header, fallback));
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Download failed');
    } finally {
      setDownloading(false);
    }
  };

  const actions = (
    <Button
      type="button"
      size="sm"
      onClick={handleDownload}
      disabled={downloading}
      className="h-9 px-4 rounded-lg gap-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white"
    >
      <Download className="w-3.5 h-3.5" />
      {downloading ? 'Exporting…' : 'Export'}
    </Button>
  );

  return (
    <CollectionSection
      title="Collector productivity MIS"
      subtitle="Collections / PTP kept% / punches by agent"
      icon={Users}
      actions={actions}
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className={labelClass}>From</label>
          <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={controlClass} />
        </div>
        <div>
          <label className={labelClass}>To</label>
          <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={controlClass} />
        </div>
        <div>
          <label className={labelClass}>Format</label>
          <select value={format} onChange={(e) => setFormat(e.target.value)} className={controlClass}>
            <option value="csv">CSV</option>
            <option value="xlsx">XLSX</option>
          </select>
        </div>
      </div>
      {error && (
        <p className="mt-3 text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</p>
      )}
      <p className={cn(collectionUi.muted, 'mt-2')}>Exports reflect the selected date range and format.</p>
    </CollectionSection>
  );
}