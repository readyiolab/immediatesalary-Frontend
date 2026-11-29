import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Download, FileText, Mail, RefreshCw, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { collectionAPI } from '@/lib/api/collection';
import { downloadBlob, filenameFromContentDisposition } from '@/utils/downloadBlob';
import { collectionUi, formatInr } from '@/components/admin/collections/shared/collectionUi';
import CollectionSection from '@/components/admin/collections/shared/CollectionSection';
import { cn } from '@/lib/utils';

function noticeStatusLabel(status) {
  return String(status || '').replace(/_/g, ' ');
}

function isTimeoutError(err) {
  const code = String(err?.code || '');
  const msg = String(err?.message || '');
  return (
    code === 'ECONNABORTED' ||
    /timeout/i.test(msg) ||
    /took too long/i.test(msg)
  );
}

function formatRequestError(err, fallback) {
  if (isTimeoutError(err)) {
    return 'This took too long — try fewer accounts or retry in a moment.';
  }
  return err?.message || fallback;
}

export default function LegalNoticePanel({ canSendNotices = false }) {
  const [accounts, setAccounts] = useState([]);
  const [pagination, setPagination] = useState({});
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(() => new Set());
  const [batch, setBatch] = useState(null);
  const [recentBatches, setRecentBatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [sending, setSending] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [error, setError] = useState('');
  const [softNotice, setSoftNotice] = useState('');
  const [notice, setNotice] = useState('');

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await collectionAPI.getLegalNoticeEligibleLoans({
        page,
        limit: 25,
        search: search || undefined,
      });
      if (response?.status !== 1) throw new Error(response?.message || 'Failed to load eligible accounts');
      setAccounts(response.data?.repayments || []);
      setPagination(response.data?.pagination || {});
    } catch (loadError) {
      setError(formatRequestError(loadError, 'Failed to load eligible accounts'));
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  const loadRecentBatches = useCallback(async () => {
    try {
      const response = await collectionAPI.getLegalNoticeBatches();
      if (response?.status === 1) {
        setRecentBatches(response.data || []);
        setSoftNotice('');
      }
    } catch (loadError) {
      // Do not wipe a successful eligible-list view with a full-page red banner
      setSoftNotice(
        formatRequestError(loadError, 'Could not refresh recent notice batches')
      );
    }
  }, []);

  const loadBatch = useCallback(async (batchId) => {
    const response = await collectionAPI.getLegalNoticeBatch(batchId);
    if (response?.status !== 1) throw new Error(response?.message || 'Failed to load notice batch');
    setBatch(response.data);
  }, []);

  useEffect(() => { loadAccounts(); }, [loadAccounts]);
  useEffect(() => { loadRecentBatches(); }, [loadRecentBatches]);

  useEffect(() => {
    const batchId = batch?.batch?.id;
    if (!batchId || !['queued', 'processing'].includes(batch.batch.status)) return undefined;
    const timer = setInterval(() => {
      loadBatch(batchId)
        .then(loadRecentBatches)
        .catch((loadError) => setSoftNotice(formatRequestError(loadError, 'Could not refresh delivery status')));
    }, 5000);
    return () => clearInterval(timer);
  }, [batch, loadBatch, loadRecentBatches]);

  const selectedIds = useMemo(() => [...selected], [selected]);
  const currentPageSelected = accounts.length > 0 && accounts.every((row) => selected.has(row.loan_application_id));

  const toggleOne = (id) => {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else if (next.size < 50) next.add(id);
      return next;
    });
  };

  const togglePage = () => {
    setSelected((previous) => {
      const next = new Set(previous);
      if (currentPageSelected) {
        accounts.forEach((row) => next.delete(row.loan_application_id));
      } else {
        accounts.forEach((row) => {
          if (next.size < 50) next.add(row.loan_application_id);
        });
      }
      return next;
    });
  };

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const prepareBatch = async () => {
    setPreparing(true);
    setError('');
    setNotice('');
    setSoftNotice('');
    try {
      const response = await collectionAPI.createLegalNoticeBatch({ loanApplicationIds: selectedIds });
      if (response?.status !== 1) throw new Error(response?.message || 'Could not prepare notice batch');
      setBatch(response.data);
      setSelected(new Set());
      setNotice('Review each borrower, address, email and amount before sending. Draft PDFs are available to download.');
      await loadRecentBatches();
    } catch (prepareError) {
      setError(formatRequestError(prepareError, 'Could not prepare notice batch'));
    } finally {
      setPreparing(false);
    }
  };

  const downloadNotice = async (noticeId) => {
    if (downloadingId) return;
    setDownloadingId(noticeId);
    setError('');
    try {
      const batchId = batch?.batch?.id;
      const response = await collectionAPI.downloadLegalNoticePdf(batchId, noticeId);
      const blob = response?.data instanceof Blob ? response.data : new Blob([response?.data || response]);
      downloadBlob(
        blob,
        filenameFromContentDisposition(
          response?.headers?.['content-disposition'],
          `Legal_Notice_${noticeId}.pdf`
        ),
        'application/pdf'
      );
    } catch (downloadError) {
      setError(formatRequestError(downloadError, 'Could not download this notice'));
    } finally {
      setDownloadingId(null);
    }
  };

  const sendBatch = async () => {
    if (!canSendNotices || !batch?.batch?.id) return;
    const readyCount = batch.notices.filter((item) => item.status === 'ready').length;
    if (!readyCount) return;
    const confirmed = window.confirm(
      `Send ${readyCount} individual legal notice email(s)? Each customer will receive only their own PDF. Verify the account data and the executed loan agreement before continuing.`
    );
    if (!confirmed) return;
    setSending(true);
    setError('');
    try {
      const response = await collectionAPI.sendLegalNoticeBatch(batch.batch.id, { confirmed: true });
      if (response?.status !== 1) throw new Error(response?.message || 'Could not queue notices');
      setBatch(response.data);
      setNotice('Batch queued. Delivery status will update here; failed or stale notices will remain visible.');
      await loadRecentBatches();
    } catch (sendError) {
      setError(formatRequestError(sendError, 'Could not queue notices'));
    } finally {
      setSending(false);
    }
  };

  const openBatch = async (batchId) => {
    setError('');
    setSoftNotice('');
    try {
      await loadBatch(batchId);
    } catch (loadError) {
      setError(formatRequestError(loadError, 'Could not open notice batch'));
    }
  };

  const formatDate = (value) => value
    ? new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString('en-IN')
    : '—';

  return (
    <div className={collectionUi.sectionGap}>
      <CollectionSection
        title="Demand notice batches"
        subtitle="Prepare individual borrower notices from current overdue loan data. Every batch is limited to 50 accounts; recipients receive separate emails and never see other customers."
        icon={FileText}
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-lg border-[#E2E8F0]"
            onClick={() => {
              loadAccounts();
              loadRecentBatches();
            }}
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Refresh
          </Button>
        }
      />

      <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-950">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          A generated PDF is an account snapshot, not legal advice. Verify the agreement, ledger, customer identity,
          address, email and charge recoverability before sending. Notices are never sent automatically.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </div>
      )}
      {softNotice && !error && (
        <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">
          {softNotice}
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      <CollectionSection
        title="Past-due accounts"
        subtitle="Choose up to 50 accounts to prepare as a reviewable batch"
        noPad
        actions={
          <form onSubmit={handleSearch} className="flex gap-2">
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Borrower or loan account"
              className="h-8 w-56 text-xs rounded-lg border-[#E2E8F0]"
            />
            <Button type="submit" variant="outline" size="sm" className="rounded-lg border-[#E2E8F0]">
              Search
            </Button>
          </form>
        }
      >
        <div className="overflow-x-auto border-t border-[#E2E8F0]">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead className={collectionUi.tableHead}>
              <tr>
                <th className="w-10 p-2">
                  <input aria-label="Select all accounts on this page" type="checkbox" checked={currentPageSelected} onChange={togglePage} />
                </th>
                <th className="p-2">Borrower / account</th>
                <th className="p-2">Email</th>
                <th className="p-2">Due date</th>
                <th className="p-2">DPD</th>
                <th className="p-2 text-right">Balance shown</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" className="p-6 text-center text-[#64748B]">Loading overdue accounts…</td></tr>
              ) : accounts.length === 0 ? (
                <tr><td colSpan="6" className="p-6 text-center text-[#64748B]">No past-due accounts found.</td></tr>
              ) : accounts.map((row) => (
                <tr key={row.loan_application_id} className={cn('border-t border-[#E2E8F0]', collectionUi.tableRowHover)}>
                  <td className="p-2">
                    <input
                      aria-label={`Select ${row.borrower_name || 'borrower'} ${row.loan_account_number || ''}`}
                      type="checkbox"
                      checked={selected.has(row.loan_application_id)}
                      disabled={!selected.has(row.loan_application_id) && selected.size >= 50}
                      onChange={() => toggleOne(row.loan_application_id)}
                    />
                  </td>
                  <td className="p-2">
                    <div className="font-medium text-[#0F172A]">{row.borrower_name || 'Name unavailable'}</div>
                    <div className="text-[#64748B]">{row.loan_account_number || row.application_number || `Loan ${row.loan_application_id}`}</div>
                  </td>
                  <td className="p-2 text-[#64748B]">{row.email || 'Email unavailable'}</td>
                  <td className="p-2 text-[#64748B]">{formatDate(row.due_date)}</td>
                  <td className="p-2 text-[#64748B]">{Math.max(0, Number(row.days_overdue || 0))}</td>
                  <td className="p-2 text-right font-medium text-[#0F172A]">{formatInr(row.total_due_with_penalty || row.principal_due)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-t border-[#E2E8F0]">
          <div className={collectionUi.muted}>
            {selected.size} selected · {pagination.total || 0} matching accounts
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" className="rounded-lg border-[#E2E8F0]" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Previous</Button>
            <span className={collectionUi.muted}>Page {page} of {pagination.totalPages || 1}</span>
            <Button type="button" variant="outline" size="sm" className="rounded-lg border-[#E2E8F0]" disabled={page >= (pagination.totalPages || 1) || loading} onClick={() => setPage((value) => value + 1)}>Next</Button>
            <Button type="button" size="sm" disabled={!selected.size || preparing} onClick={prepareBatch}>
              <FileText className="mr-1.5 h-3.5 w-3.5" /> {preparing ? 'Preparing…' : 'Prepare review batch'}
            </Button>
          </div>
        </div>
      </CollectionSection>

      {batch && (
        <CollectionSection
          title={`Batch #${batch.batch.id} · ${noticeStatusLabel(batch.batch.status)}`}
          subtitle={`${batch.batch.sent_count || 0} sent · ${batch.batch.failed_count || 0} failed or needing review · ${batch.notices.length} total`}
          noPad
          actions={
            canSendNotices && batch.batch.status === 'draft' ? (
              <Button type="button" size="sm" disabled={sending || !batch.notices.some((item) => item.status === 'ready')} onClick={sendBatch}>
                <Send className="mr-1.5 h-3.5 w-3.5" /> {sending ? 'Queueing…' : 'Confirm & send batch'}
              </Button>
            ) : null
          }
        >
          <div className="overflow-x-auto border-t border-[#E2E8F0]">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className={collectionUi.tableHead}>
                <tr><th className="p-2">Borrower / account</th><th className="p-2">Recipient</th><th className="p-2">As of / amount</th><th className="p-2">Status / issue</th><th className="p-2 text-right">PDF</th></tr>
              </thead>
              <tbody>
                {batch.notices.map((item) => (
                  <tr key={item.id} className={cn('border-t border-[#E2E8F0]', collectionUi.tableRowHover)}>
                    <td className="p-2">
                      <div className="font-medium text-[#0F172A]">{item.snapshot?.borrower?.name || `Loan ${item.loan_application_id}`}</div>
                      <div className="text-[#64748B]">{item.snapshot?.loan?.accountNumber || ''}</div>
                    </td>
                    <td className="p-2 text-[#64748B]">{item.recipient_email || '—'}</td>
                    <td className="p-2 text-[#64748B]">
                      {item.snapshot ? (
                        <>{formatDate(item.snapshot.asOfDate)}<div className="font-medium text-[#0F172A]">{formatInr(item.snapshot.loan.totalOutstanding)}</div></>
                      ) : '—'}
                    </td>
                    <td className="p-2">
                      <span className="capitalize text-[#0F172A]">{noticeStatusLabel(item.status)}</span>
                      {item.failure_reason && <div className="max-w-[320px] text-red-700">{item.failure_reason}</div>}
                    </td>
                    <td className="p-2 text-right">
                      {item.snapshot && ['ready', 'sent', 'failed'].includes(item.status) && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={Boolean(downloadingId)}
                          onClick={() => downloadNotice(item.id)}
                        >
                          <Download className="mr-1 h-3.5 w-3.5" />
                          {downloadingId === item.id ? 'Generating PDF…' : 'Download'}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CollectionSection>
      )}

      {recentBatches.length > 0 && (
        <CollectionSection title="Recent notice batches" icon={Mail}>
          <div className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] overflow-hidden">
            {recentBatches.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => openBatch(item.id)}
                className={cn(
                  'flex w-full flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-left text-xs',
                  collectionUi.tableRowHover
                )}
              >
                <span className="font-medium text-[#0F172A]">
                  Batch #{item.id} · <span className="capitalize">{noticeStatusLabel(item.status)}</span>
                </span>
                <span className="text-[#64748B]">
                  {item.sent_count || 0} sent / {item.total_count || 0} · {formatDate(item.created_at)}
                </span>
              </button>
            ))}
          </div>
        </CollectionSection>
      )}
    </div>
  );
}
