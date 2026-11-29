import { CollectionStatusBadge } from '@/components/admin/collections/shared/CollectionStatusBadge';

export function mandateStatusMeta(status) {
  const s = String(status || '').toLowerCase();
  if (['registered', 'authorized', 'active', 'success', 'completed'].includes(s)) {
    return { label: 'Active', variant: 'success' };
  }
  if (['pending', 'initiated', 'created', 'processing', 'in_process', 'in progress'].includes(s)) {
    return { label: 'Pending', variant: 'warning' };
  }
  if (['failed', 'rejected', 'expired', 'revoked', 'cancelled', 'canceled', 'dropped'].includes(s)) {
    return { label: s === 'rejected' ? 'Rejected' : 'Failed', variant: 'danger' };
  }
  return { label: status || 'Unknown', variant: 'neutral' };
}

export function presentmentStatusMeta(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'pending_bank_confirmation') return { label: 'In clearing', variant: 'warning' };
  if (s === 'failed') return { label: 'Failed at bank', variant: 'danger' };
  if (s === 'debited_or_paid') return { label: 'Settled', variant: 'success' };
  return { label: 'Not presented', variant: 'neutral' };
}

export function debitStatusMeta(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'success') return { label: 'Settled', variant: 'success' };
  if (s === 'in_process' || s === 'initiated') return { label: 'In clearing', variant: 'warning' };
  if (s === 'failure' || s === 'failed' || s === 'rejected') return { label: 'Failed at bank', variant: 'danger' };
  if (s === 'cancelled' || s === 'canceled' || s === 'voided') return { label: 'Cancelled', variant: 'neutral' };
  return { label: status || 'Unknown', variant: 'neutral' };
}

export function MandateStatusBadge({ status }) {
  const meta = mandateStatusMeta(status);
  return <CollectionStatusBadge label={meta.label} variant={meta.variant} />;
}

export function PresentmentStatusBadge({ status }) {
  const meta = presentmentStatusMeta(status);
  return <CollectionStatusBadge label={meta.label} variant={meta.variant} />;
}

export function DebitStatusBadge({ status }) {
  const meta = debitStatusMeta(status);
  return <CollectionStatusBadge label={meta.label} variant={meta.variant} />;
}

export function extractRepaymentIdFromMrn(mrn) {
  const m = String(mrn || '').match(/^EBDR(\d+)/i);
  return m ? Number(m[1]) : null;
}
