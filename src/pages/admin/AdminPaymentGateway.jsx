import React, { useState, useEffect, useCallback, useRef } from 'react';
import { adminAPI } from '@/lib/api/admin';
import { invalidateApiGetCache } from '@/lib/api/apiGetCache';
import { RefreshCw, Play, Settings2, AlertCircle, CheckCircle } from 'lucide-react';
import { Spinner } from '@/components/ui/spinner';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { enachUi } from '@/components/admin/enach/enachUi';
import EnachCollectionDesk from '@/components/admin/enach/EnachCollectionDesk';
import EnachMandatesTab from '@/components/admin/enach/EnachMandatesTab';
import EnachHistoryTab from '@/components/admin/enach/EnachHistoryTab';
import EnachSettingsSheet from '@/components/admin/enach/EnachSettingsSheet';
import AutoDebitRunDialog from '@/components/admin/enach/dialogs/AutoDebitRunDialog';
import CollectEmiDialog from '@/components/admin/enach/dialogs/CollectEmiDialog';
import BulkCollectDialog from '@/components/admin/enach/dialogs/BulkCollectDialog';
import CancelPresentmentDialog from '@/components/admin/enach/dialogs/CancelPresentmentDialog';
import DebitDetailDialog from '@/components/admin/enach/dialogs/DebitDetailDialog';
import { extractRepaymentIdFromMrn } from '@/components/admin/enach/enachStatus';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { hasPermission } from '@/lib/permissionUtils';
import { normalizeAdminRole } from '@/config/adminNavigation';

export default function AdminPaymentGateway() {
  const { admin } = useAdminAuth();
  const roleKey = normalizeAdminRole(admin?.role_code || admin?.role);
  const isSuper = roleKey === 'super_admin' || roleKey === 'org_admin';
  const isCollectionDesk =
    roleKey === 'collection_manager' || roleKey === 'collection_executive';
  const canSettings =
    isSuper ||
    isCollectionDesk ||
    !admin?.has_custom_permissions ||
    hasPermission(admin?.permissionMap, 'payment.enach_settings', 'can_edit') ||
    hasPermission(admin?.permissionMap, 'payment.enach', 'can_edit');

  const [activeTab, setActiveTab] = useState('collection');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [mandatesLoaded, setMandatesLoaded] = useState(false);
  const [debitsLoaded, setDebitsLoaded] = useState(false);
  const deskRefreshRef = useRef(null);

  const [mandates, setMandates] = useState([]);
  const [loadingMandates, setLoadingMandates] = useState(false);
  const [pagination, setPagination] = useState({ hasNext: false, showing: { from: 0, to: 0 } });
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedMandates, setSelectedMandates] = useState([]);
  const [syncingMandateId, setSyncingMandateId] = useState(null);

  const [debits, setDebits] = useState([]);
  const [loadingDebits, setLoadingDebits] = useState(false);
  const [debitsPagination, setDebitsPagination] = useState({ hasNext: false, showing: { from: 0, to: 0 } });
  const [debitsStatusFilter, setDebitsStatusFilter] = useState('all');
  const [searchDebitQuery, setSearchDebitQuery] = useState('');
  const [debitsPage, setDebitsPage] = useState(1);
  const [selectedDebitsForCancel, setSelectedDebitsForCancel] = useState([]);

  const [showAutoDebitDialog, setShowAutoDebitDialog] = useState(false);
  const [runningAutoDebit, setRunningAutoDebit] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkPresentmentDate, setBulkPresentmentDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [submittingBulk, setSubmittingBulk] = useState(false);
  const [debitModal, setDebitModal] = useState(null);
  const [submittingDebit, setSubmittingDebit] = useState(false);
  const [detailItem, setDetailItem] = useState(null);
  const [cancelModal, setCancelModal] = useState({
    open: false,
    items: [],
    reason: '',
    forceLocalVoid: true,
    confirmPastPresentmentDate: false,
    submitting: false,
  });
  const [banner, setBanner] = useState({ type: '', text: '' });

  const statusLabel = (status) =>
    ({
      registered: 'Active',
      authorized: 'Active',
      active: 'Active',
      success: 'Active',
      completed: 'Active',
      pending: 'Pending',
      initiated: 'Pending',
      processing: 'Pending',
      in_process: 'Pending',
      failed: 'Failed',
      rejected: 'Rejected',
      expired: 'Expired',
      revoked: 'Revoked',
      cancelled: 'Cancelled',
      dropped: 'Failed',
    }[String(status || '').toLowerCase()] || 'Status unavailable');

  const loadMandates = useCallback(
    async (page = 1) => {
      setLoadingMandates(true);
      try {
        const params = { current: page, pageSize: 25, mandateType: 'ENACH' };
        if (statusFilter !== 'all') params.status = statusFilter;
        if (searchQuery.trim()) {
          const q = searchQuery.trim();
          if (q.toUpperCase().startsWith('UMN')) params.umrn = q;
          else if (q.toUpperCase().startsWith('UM')) params.mandateId = q;
          else params.transactionId = q;
        }
        const res = await adminAPI.getEasebuzzMandates(params);
        if (res?.status === 1 || res?.success) {
          const raw = res.data || {};
          const list = Array.isArray(raw.results) ? raw.results : [];
          setMandates(list);
          setPagination(raw.pagination || { hasNext: false, showing: { from: 1, to: list.length } });
          setCurrentPage(page);
          if (raw.providerSyncError) {
            const providerLabel =
              String(raw.provider || '').toLowerCase() === 'razorpay' ? 'Razorpay' : 'Easebuzz';
            setBanner({
              type: 'error',
              text: `Showing saved mandate records. ${providerLabel} sync issue: ${raw.providerSyncError}`,
            });
          } else if (String(raw.provider || '').toLowerCase() === 'razorpay') {
            setBanner({ type: '', text: '' });
          }
        } else {
          setBanner({ type: 'error', text: res?.message || 'Failed to fetch customer mandates.' });
        }
      } catch (e) {
        setBanner({
          type: 'error',
          text: e.response?.data?.message || e.message || 'Failed to fetch mandates',
        });
      } finally {
        setLoadingMandates(false);
        setMandatesLoaded(true);
      }
    },
    [statusFilter, searchQuery]
  );

  const loadDebits = useCallback(
    async (page = 1) => {
      setLoadingDebits(true);
      try {
        const params = { current: page, pageSize: 25, mandateType: 'ENACH' };
        if (debitsStatusFilter !== 'all') params.status = debitsStatusFilter;
        if (searchDebitQuery.trim()) params.merchantRequestNumber = searchDebitQuery.trim();
        const res = await adminAPI.getEasebuzzDebits(params);
        if (res?.status === 1 || res?.success) {
          const raw = res.data || {};
          const list = Array.isArray(raw.results) ? raw.results : [];
          setDebits(list);
          setDebitsPagination(
            raw.pagination || { hasNext: false, showing: { from: 1, to: list.length } }
          );
          setDebitsPage(page);
        }
      } catch (e) {
        console.error('[AdminPaymentGateway] Error loading debits:', e);
      } finally {
        setLoadingDebits(false);
        setDebitsLoaded(true);
      }
    },
    [debitsStatusFilter, searchDebitQuery]
  );

  useEffect(() => {
    if (activeTab === 'mandates' && !mandatesLoaded && !loadingMandates) loadMandates(1);
    else if (activeTab === 'debits' && !debitsLoaded && !loadingDebits) loadDebits(1);
  }, [
    activeTab,
    mandatesLoaded,
    debitsLoaded,
    loadingMandates,
    loadingDebits,
    loadMandates,
    loadDebits,
  ]);

  const handleSyncMandate = async (mandate) => {
    const identifier = mandate.transaction_id || mandate.id || mandate.umrn;
    if (!identifier) return;
    setSyncingMandateId(identifier);
    try {
      const res = await adminAPI.syncEasebuzzMandate(identifier, {
        transactionId: mandate.transaction_id || mandate.id,
        umrn: mandate.umrn,
      });
      const data = res?.data || res || {};
      const newStatus = String(data.status || '').toLowerCase();
      if (!['registered', 'pending', 'failed'].includes(newStatus)) {
        throw new Error('Provider did not confirm a mandate status. Please retry shortly.');
      }
      const newUmrn = data.umrn || mandate.umrn;
      const providerLabel =
        String(data.provider || mandate.provider || 'razorpay').toLowerCase() === 'razorpay'
          ? 'Razorpay'
          : 'Easebuzz';
      setMandates((prev) =>
        prev.map((m) =>
          (m.id && m.id === mandate.id) ||
          (m.transaction_id && m.transaction_id === mandate.transaction_id)
            ? { ...m, status: newStatus, umrn: newUmrn || m.umrn }
            : m
        )
      );
      setBanner({
        type: newStatus === 'failed' ? 'error' : 'success',
        text: `${providerLabel} confirmed mandate status: ${statusLabel(newStatus)}${
          newUmrn && newUmrn !== 'Pending' ? ` · UMRN: ${newUmrn}` : ''
        }`,
      });
      if (newStatus === 'registered') {
        loadMandates(currentPage);
      }
    } catch (err) {
      setBanner({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Failed to sync mandate status',
      });
    } finally {
      setSyncingMandateId(null);
    }
  };

  const executeAutoDebitRun = async () => {
    setShowAutoDebitDialog(false);
    setRunningAutoDebit(true);
    setBanner({ type: '', text: '' });
    try {
      const res = await adminAPI.runAutoDebitNow();
      if (res?.status === 1 || res?.success) {
        const d = res.data || {};
        setBanner({
          type: 'success',
          text: `Auto-debit run completed: ${d.presented || 0} presented, ${d.settled || 0} settled, ${d.failed || 0} failed.`,
        });
        if (debitsLoaded) loadDebits(1);
        if (mandatesLoaded) loadMandates(1);
        deskRefreshRef.current?.();
      } else {
        setBanner({ type: 'error', text: res?.message || 'Auto-debit execution failed.' });
      }
    } catch (err) {
      setBanner({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Auto-debit run error',
      });
    } finally {
      setRunningAutoDebit(false);
    }
  };

  const isSelected = (m) =>
    selectedMandates.some(
      (x) => (x.id && x.id === m.id) || (x.transaction_id && x.transaction_id === m.transaction_id)
    );

  const toggleSelectMandate = (m) => {
    if (isSelected(m)) {
      setSelectedMandates((prev) =>
        prev.filter(
          (x) => !((x.id && x.id === m.id) || (x.transaction_id && x.transaction_id === m.transaction_id))
        )
      );
    } else {
      setSelectedMandates((prev) => [...prev, m]);
    }
  };

  const filteredMandates = mandates.filter((item) => {
    const q = searchQuery.toLowerCase().trim();
    const rawStatus = String(item.status || '').toLowerCase();
    const normalizedStatus = ['registered', 'authorized', 'active', 'success', 'completed'].includes(
      rawStatus
    )
      ? 'registered'
      : ['failed', 'rejected', 'expired', 'revoked', 'cancelled', 'dropped'].includes(rawStatus)
        ? 'failed'
        : rawStatus;
    const wantedStatus =
      statusFilter === 'authorized'
        ? 'registered'
        : statusFilter === 'initiated'
          ? 'pending'
          : statusFilter;
    if (statusFilter !== 'all' && normalizedStatus !== wantedStatus) return false;
    if (!q) return true;
    return (
      item.customer_name?.toLowerCase().includes(q) ||
      item.application_no?.toLowerCase().includes(q) ||
      item.customer_phone?.includes(q) ||
      item.umrn?.toLowerCase().includes(q) ||
      item.transaction_id?.toLowerCase().includes(q)
    );
  });

  const eligibleMandates = filteredMandates.filter((m) =>
    ['authorized', 'registered'].includes(String(m.status).toLowerCase())
  );
  const isAllSelected =
    eligibleMandates.length > 0 && eligibleMandates.every((m) => isSelected(m));
  const toggleSelectAll = () => {
    if (isAllSelected) setSelectedMandates([]);
    else setSelectedMandates([...eligibleMandates]);
  };

  const filteredDebits = debits.filter((item) => {
    if (!searchDebitQuery.trim()) return true;
    const q = searchDebitQuery.toLowerCase().trim();
    return (
      item.merchant_request_number?.toLowerCase().includes(q) ||
      item.bank_reference_number?.toLowerCase().includes(q) ||
      item.umrn?.toLowerCase().includes(q) ||
      item.mandate?.transaction_id?.toLowerCase().includes(q)
    );
  });

  const toggleDebitCancelSelect = (d) => {
    const key = d.merchant_request_number || d.id;
    setSelectedDebitsForCancel((prev) =>
      prev.some((x) => (x.merchant_request_number || x.id) === key)
        ? prev.filter((x) => (x.merchant_request_number || x.id) !== key)
        : [...prev, d]
    );
  };

  const openCancelModal = (items) => {
    setCancelModal({
      open: true,
      items: items || [],
      reason: '',
      forceLocalVoid: true,
      confirmPastPresentmentDate: false,
      submitting: false,
    });
  };

  const submitCancelPresentments = async () => {
    if (!cancelModal.reason || cancelModal.reason.trim().length < 5) {
      setBanner({ type: 'error', text: 'Enter a cancel remark (at least 5 characters).' });
      return;
    }
    setCancelModal((m) => ({ ...m, submitting: true }));
    try {
      const items = (cancelModal.items || [])
        .map((d) => ({
          repaymentId: d.repayment_id || extractRepaymentIdFromMrn(d.merchant_request_number),
          merchantRequestNumber: d.merchant_request_number || d.id,
        }))
        .filter((x) => x.repaymentId || x.merchantRequestNumber);

      let res;
      if (items.length === 1) {
        res = await adminAPI.cancelEasebuzzDebit({
          repaymentId: items[0].repaymentId,
          merchantRequestNumber: items[0].merchantRequestNumber,
          reason: cancelModal.reason.trim(),
          forceLocalVoid: cancelModal.forceLocalVoid,
          confirmPastPresentmentDate: cancelModal.confirmPastPresentmentDate,
        });
      } else {
        res = await adminAPI.bulkCancelEasebuzzDebits({
          items,
          reason: cancelModal.reason.trim(),
          forceLocalVoid: cancelModal.forceLocalVoid,
          confirmPastPresentmentDate: cancelModal.confirmPastPresentmentDate,
        });
      }
      const d = res?.data || {};
      const bankWarn =
        d.bankMayStillDebit || (d.details || []).some((r) => r.bankMayStillDebit);
      setBanner({
        type: res?.status === 1 || res?.success ? 'success' : 'error',
        text:
          (res?.message ||
            (items.length === 1
              ? 'Cancel request processed'
              : `Bulk cancel: ${d.success || 0} ok, ${d.failed || 0} failed`)) +
          (bankWarn
            ? ' — Provider may not have confirmed; bank can still debit on presentment date.'
            : ''),
      });
      setCancelModal({
        open: false,
        items: [],
        reason: '',
        forceLocalVoid: true,
        confirmPastPresentmentDate: false,
        submitting: false,
      });
      setSelectedDebitsForCancel([]);
      loadDebits(1);
      deskRefreshRef.current?.();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Cancel failed',
      });
      setCancelModal((m) => ({ ...m, submitting: false }));
    }
  };

  const openCollectModal = (payload) => {
    const mandateMax = payload.mandateMax != null ? Number(payload.mandateMax) : null;
    const debitAmount = Number(payload.amount || 0);
    const overCap = mandateMax != null && mandateMax > 0 && debitAmount > mandateMax;
    setDebitModal({
      isOpen: true,
      mandateId: payload.mandateId || '',
      transactionId: payload.transactionId || '',
      repaymentId: payload.repaymentId || null,
      applicationNo: payload.applicationNo || 'Manual',
      customerName: payload.customerName || '',
      customerPhone: payload.customerPhone || '',
      bankName: payload.bankName || 'Bank',
      accountNumber: payload.accountNumber || '',
      amount: String(debitAmount || ''),
      regularAmount: payload.regularAmount != null ? Number(payload.regularAmount) : null,
      penaltyAmount: payload.penaltyAmount != null ? Number(payload.penaltyAmount) : null,
      paidSoFar: payload.paidSoFar != null ? Number(payload.paidSoFar) : null,
      mandateMax,
      remainingCapacity:
        payload.remainingCapacity != null
          ? Number(payload.remainingCapacity)
          : mandateMax != null
            ? Math.round((mandateMax - debitAmount) * 100) / 100
            : null,
      canCollect: payload.canCollect !== false && !overCap,
      overMandateCap: Boolean(payload.overMandateCap || overCap),
      presentmentDate: new Date().toISOString().slice(0, 10),
    });
  };

  const handleConfirmDebitSubmit = async (e) => {
    e?.preventDefault?.();
    if (!debitModal) return;
    setSubmittingDebit(true);
    setBanner({ type: '', text: '' });
    if (debitModal.overMandateCap || debitModal.canCollect === false) {
      setBanner({
        type: 'error',
        text: 'Debit exceeds mandate authorization ceiling. Re-initiate customer e-mandate for a higher ceiling.',
      });
      setSubmittingDebit(false);
      return;
    }
    try {
      const res = await adminAPI.initiateEasebuzzDebit({
        repaymentId: debitModal.repaymentId || undefined,
        transactionId: debitModal.transactionId,
        amount: Number(debitModal.amount),
        presentmentDate: debitModal.presentmentDate,
      });
      if (res?.status === 1 || res?.success) {
        setBanner({
          type: 'success',
          text: `Debit presentment of ₹${Number(debitModal.amount).toLocaleString('en-IN')} submitted for ${debitModal.customerName}.`,
        });
        setDebitModal(null);
        if (debitsLoaded) loadDebits(1);
        if (mandatesLoaded) loadMandates(currentPage);
      } else {
        setBanner({ type: 'error', text: res?.message || 'Failed to submit debit request.' });
      }
    } catch (err) {
      setBanner({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Failed to submit debit request',
      });
    } finally {
      setSubmittingDebit(false);
    }
  };

  const handleConfirmBulkDebit = async (e) => {
    e?.preventDefault?.();
    if (!selectedMandates.length) return;
    setSubmittingBulk(true);
    setBanner({ type: '', text: '' });
    try {
      const items = selectedMandates.map((m) => ({
        repaymentId: m.pending_repayment_id || undefined,
        transactionId: m.transaction_id,
        amount: Number(m.pending_repayment_amount || m.amount || 0),
        applicationNo: m.application_no || 'Direct',
        customerName: m.customer_name,
      }));
      const res = await adminAPI.bulkInitiateEasebuzzDebits({
        items,
        presentmentDate: bulkPresentmentDate,
      });
      if (res?.status === 1 || res?.success) {
        const d = res.data || {};
        setBanner({
          type: 'success',
          text: `Bulk collection submitted: ${d.success || selectedMandates.length} to NPCI, ${d.failed || 0} failed.`,
        });
        setBulkModalOpen(false);
        setSelectedMandates([]);
        if (debitsLoaded) loadDebits(1);
        if (mandatesLoaded) loadMandates(1);
      } else {
        setBanner({ type: 'error', text: res?.message || 'Failed to submit bulk debit requests.' });
      }
    } catch (err) {
      setBanner({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Failed to submit bulk debit requests',
      });
    } finally {
      setSubmittingBulk(false);
    }
  };

  const saveSettings = async (patch) => {
    if (!canSettings) {
      setBanner({ type: 'error', text: 'You do not have permission to change collection settings.' });
      return;
    }
    setSavingSettings(true);
    try {
      const res = await adminAPI.updateEnachCollectionSettings(patch);
      setSettings((s) => ({ ...(s || {}), ...(res?.data || patch) }));
      setBanner({ type: 'success', text: 'Collection settings updated.' });
      deskRefreshRef.current?.();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Failed to save settings',
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleRefresh = () => {
    invalidateApiGetCache();
    if (activeTab === 'mandates') loadMandates(currentPage);
    else if (activeTab === 'debits') loadDebits(debitsPage);
    else deskRefreshRef.current?.();
  };

  return (
    <div className={cn('mx-auto max-w-[1600px] px-4 py-5 sm:px-6 sm:py-7', enachUi.page)}>
      <div className={cn(enachUi.header, 'flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between')}>
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            eNACH Collection Desk
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Presentments, mandates, and clearing — banking ops view
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
            disabled={runningAutoDebit}
            onClick={() => setShowAutoDebitDialog(true)}
          >
            {runningAutoDebit ? (
              <Spinner className="w-3.5 h-3.5 border-white" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current" />
            )}
            Run auto-debit
          </Button>
          <Button
            type="button"
            variant="outline"
            className="rounded-lg"
            onClick={() => {
              setSettingsOpen(true);
              if (!settings) {
                adminAPI
                  .getEnachCollectionSettings()
                  .then((res) => setSettings(res?.data || null))
                  .catch(() => {});
              }
            }}
          >
            <Settings2 className="w-3.5 h-3.5" />
            Settings
          </Button>
          <Button type="button" variant="outline" className="rounded-lg" onClick={handleRefresh}>
            <RefreshCw
              className={cn(
                'w-3.5 h-3.5',
                (loadingMandates || loadingDebits || runningAutoDebit) && 'animate-spin'
              )}
            />
            Refresh
          </Button>
        </div>
      </div>

      <Alert className={enachUi.alertSoft}>
        <AlertDescription className="text-xs leading-relaxed">
          Auto presents run inside IST cutoffs{' '}
          <strong>{settings?.cutoff_morning || '07:00'}</strong> /{' '}
          <strong>{settings?.cutoff_evening || '20:00'}</strong> for EMIs due in T+
          {settings?.advance_window_working_days ?? 2} working days or overdue. Provider accept ≠
          bank settled.
        </AlertDescription>
      </Alert>

      {banner.text && (
        <div
          className={cn(
            'rounded-xl px-4 py-3 text-xs border flex items-center justify-between shadow-sm',
            banner.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          )}
        >
          <div className="flex items-center gap-2 font-medium">
            {banner.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner({ type: '', text: '' })}
            className="underline opacity-70 hover:opacity-100 ml-4"
          >
            Close
          </button>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="gap-5">
        <TabsList className={enachUi.tabList}>
          <TabsTrigger value="collection" className={enachUi.tabTrigger}>
            Collection Desk
          </TabsTrigger>
          <TabsTrigger value="mandates" className={enachUi.tabTrigger}>
            Mandates
            <span className="ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-sky-100 text-sky-800">
              {mandatesLoaded ? filteredMandates.length : '—'}
            </span>
          </TabsTrigger>
          <TabsTrigger value="debits" className={enachUi.tabTrigger}>
            History
            <span className="ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
              {debitsLoaded ? filteredDebits.length : '—'}
            </span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="collection" className="mt-0">
          <EnachCollectionDesk
            onBanner={setBanner}
            registerRefresh={(fn) => {
              deskRefreshRef.current = fn;
            }}
            onSettingsLoaded={setSettings}
            onPresentSuccess={() => {
              if (debitsLoaded) loadDebits(1);
            }}
          />
        </TabsContent>

        <TabsContent value="mandates" className="mt-0">
          <EnachMandatesTab
            mandates={filteredMandates}
            loading={loadingMandates}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            onReload={() => loadMandates(currentPage)}
            pagination={pagination}
            currentPage={currentPage}
            onPageChange={loadMandates}
            selectedMandates={selectedMandates}
            isSelected={isSelected}
            toggleSelectMandate={toggleSelectMandate}
            toggleSelectAll={toggleSelectAll}
            isAllSelected={isAllSelected}
            onCollect={openCollectModal}
            onSync={handleSyncMandate}
            syncingMandateId={syncingMandateId}
            onOpenDetail={setDetailItem}
            onBulkCollect={() => setBulkModalOpen(true)}
          />
        </TabsContent>

        <TabsContent value="debits" className="mt-0">
          <EnachHistoryTab
            debits={filteredDebits}
            loading={loadingDebits}
            searchDebitQuery={searchDebitQuery}
            setSearchDebitQuery={setSearchDebitQuery}
            debitsStatusFilter={debitsStatusFilter}
            setDebitsStatusFilter={setDebitsStatusFilter}
            onReload={() => loadDebits(debitsPage)}
            debitsPagination={debitsPagination}
            debitsPage={debitsPage}
            onPageChange={loadDebits}
            selectedDebitsForCancel={selectedDebitsForCancel}
            toggleDebitCancelSelect={toggleDebitCancelSelect}
            onOpenCancel={openCancelModal}
            onOpenDetail={setDetailItem}
          />
        </TabsContent>
      </Tabs>

      <EnachSettingsSheet
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        settings={settings}
        setSettings={setSettings}
        saving={savingSettings}
        canEdit={canSettings}
        onSave={saveSettings}
      />

      <AutoDebitRunDialog
        open={showAutoDebitDialog}
        onOpenChange={setShowAutoDebitDialog}
        onConfirm={executeAutoDebitRun}
        settingsHint={settings}
      />

      <CollectEmiDialog
        open={Boolean(debitModal?.isOpen)}
        onOpenChange={(open) => {
          if (!open) setDebitModal(null);
        }}
        debitModal={debitModal}
        setDebitModal={setDebitModal}
        submitting={submittingDebit}
        onSubmit={handleConfirmDebitSubmit}
      />

      <BulkCollectDialog
        open={bulkModalOpen}
        onOpenChange={setBulkModalOpen}
        selectedMandates={selectedMandates}
        presentmentDate={bulkPresentmentDate}
        onPresentmentDateChange={setBulkPresentmentDate}
        submitting={submittingBulk}
        onSubmit={handleConfirmBulkDebit}
      />

      <CancelPresentmentDialog
        open={cancelModal.open}
        onOpenChange={(open) => {
          if (!open) {
            setCancelModal((m) => ({ ...m, open: false }));
          }
        }}
        itemCount={cancelModal.items.length}
        reason={cancelModal.reason}
        onReasonChange={(reason) => setCancelModal((m) => ({ ...m, reason }))}
        forceLocalVoid={cancelModal.forceLocalVoid}
        onForceLocalVoidChange={(forceLocalVoid) =>
          setCancelModal((m) => ({ ...m, forceLocalVoid }))
        }
        confirmPastPresentmentDate={cancelModal.confirmPastPresentmentDate}
        onConfirmPastChange={(confirmPastPresentmentDate) =>
          setCancelModal((m) => ({ ...m, confirmPastPresentmentDate }))
        }
        submitting={cancelModal.submitting}
        onSubmit={submitCancelPresentments}
      />

      <DebitDetailDialog
        open={Boolean(detailItem)}
        onOpenChange={(open) => {
          if (!open) setDetailItem(null);
        }}
        detailItem={detailItem}
      />
    </div>
  );
}
