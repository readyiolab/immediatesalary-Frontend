import { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  RefreshCw,
  History,
  Calendar,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { collectionAPI } from '@/lib/api/collection';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import CollectionSection from '@/components/admin/collections/shared/CollectionSection';
import { collectionUi } from '@/components/admin/collections/shared/collectionUi';

export default function BureauPanel() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState(null);

  const resolveDownloadUrl = (filePath) => {
    if (!filePath) return '#';
    if (/^https?:\/\//i.test(filePath)) return filePath;

    const cleanPath = filePath.startsWith('/') ? filePath : `/${filePath}`;
    const envBase = import.meta.env.VITE_API_BASE_URL || window.location.origin;
    const apiOrigin = new URL(envBase, window.location.origin).origin;
    return `${apiOrigin}${cleanPath}`;
  };

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const response = await collectionAPI.getBureauExportHistory();
      if (response.status === 1) {
        setHistory(response.data);
      }
    } catch (err) {
      console.error('History fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    setMessage(null);
    try {
      const response = await collectionAPI.exportBureauReport({});
      if (response.status === 1) {
        setMessage({ type: 'success', text: 'Bureau report generated successfully!' });
        fetchHistory();
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to generate report' });
    } finally {
      setExporting(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const headerActions = (
    <div className="flex flex-col sm:flex-row gap-2">
      <Button
        type="button"
        variant="outline"
        onClick={() => {
          window.location.href = '/admin/cibil';
        }}
        className="h-9 rounded-lg border-[#E2E8F0]"
      >
        Advanced options
      </Button>
      <Button
        type="button"
        onClick={handleExport}
        disabled={exporting}
        className="h-9 gap-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white"
      >
        {exporting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
        {exporting ? 'Generating…' : 'Export (current month)'}
      </Button>
    </div>
  );

  return (
    <div className={cn(collectionUi.sectionGap, 'animate-in fade-in duration-500')}>

      <CollectionSection
        title="CIBIL TUDF reporting"
        subtitle="Generate official TransUnion Data Format (TUDF) pipe-delimited files"
        icon={FileText}
        actions={headerActions}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
          <div>
            <p className={collectionUi.kpiLabel}>Step 1</p>
            <p className={cn(collectionUi.body, 'mt-1')}>
              Click <strong>Export (current month)</strong> to generate TUDF.
            </p>
          </div>
          <div>
            <p className={collectionUi.kpiLabel}>Step 2</p>
            <p className={cn(collectionUi.body, 'mt-1')}>Wait for success message, then check export history.</p>
          </div>
          <div>
            <p className={collectionUi.kpiLabel}>Step 3</p>
            <p className={cn(collectionUi.body, 'mt-1')}>Download TUDF text file and upload to bureau portal.</p>
          </div>
        </div>
      </CollectionSection>

      {message && (
        <div
          className={cn(
            'p-4 rounded-xl flex items-center gap-3 border text-sm font-medium',
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-100 text-emerald-700'
              : 'bg-red-50 border-red-100 text-red-700'
          )}
        >
          {message.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          {message.text}
        </div>
      )}

      <CollectionSection
        title="Export history"
        subtitle="Previously generated bureau files"
        icon={History}
        noPad
        actions={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0"
            onClick={fetchHistory}
            title="Refresh history"
          >
            <RefreshCw className={cn('w-4 h-4 text-[#64748B]', loading && 'animate-spin')} />
          </Button>
        }
      >
        <div className={collectionUi.tableShell}>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className={collectionUi.tableHead}>
                <tr>
                  <th className="px-4 py-3 text-left">Month/Year</th>
                  <th className="px-4 py-3 text-left">Records</th>
                  <th className="px-4 py-3 text-left">Generated at</th>
                  <th className="px-4 py-3 text-right">Download</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {loading ? (
                  <tr>
                    <td colSpan="4" className="px-4 py-12 text-center text-[#64748B] text-sm">
                      Fetching history…
                    </td>
                  </tr>
                ) : history.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="px-4 py-12 text-center text-[#64748B] text-sm">
                      No exports generated yet.
                    </td>
                  </tr>
                ) : (
                  history.map((item) => (
                    <tr key={item.id} className={collectionUi.tableRowHover}>
                      <td className={collectionUi.tableCell}>
                        <div className="flex items-center gap-3">
                          <span className={cn(collectionUi.kpiIconWell, 'bg-[#F8FAFC] border border-[#E2E8F0]')}>
                            <Calendar className="w-3.5 h-3.5 text-[#64748B]" />
                          </span>
                          <span className="font-semibold text-[#0F172A]">
                            {format(new Date(item.period_year, item.period_month - 1, 1), 'MMMM yyyy')}
                          </span>
                        </div>
                      </td>
                      <td className={collectionUi.tableCell}>
                        <span className={collectionUi.badgeNeutral}>{item.record_count} records</span>
                      </td>
                      <td className={cn(collectionUi.tableCell, 'text-[#64748B]')}>
                        {format(new Date(item.created_at), 'dd MMM, hh:mm a')}
                      </td>
                      <td className={cn(collectionUi.tableCell, 'text-right')}>
                        <a
                          href={resolveDownloadUrl(item.file_path)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 text-[#4F46E5] hover:text-[#4338CA] font-semibold text-xs"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download TUDF (.txt)
                        </a>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </CollectionSection>
    </div>
  );
}