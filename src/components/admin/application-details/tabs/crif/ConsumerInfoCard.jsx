import { useState } from 'react';
import { User } from 'lucide-react';

const COLLAPSE_AFTER = 2;

function CollapsibleValueList({ values }) {
  const [expanded, setExpanded] = useState(false);
  const list = Array.isArray(values) ? values.filter(Boolean) : [];
  if (!list.length) return null;
  if (list.length <= COLLAPSE_AFTER) {
    return <p className="text-sm text-slate-900 font-medium mt-0.5 break-words">{list.join(', ')}</p>;
  }
  const visible = expanded ? list : list.slice(0, COLLAPSE_AFTER);
  return (
    <div className="mt-0.5 space-y-1">
      <p className="text-sm text-slate-900 font-medium break-words">{visible.join(', ')}</p>
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="text-[11px] font-semibold text-slate-600 underline-offset-2 hover:underline"
      >
        {expanded ? 'Show less' : `Show all (${list.length})`}
      </button>
    </div>
  );
}

export default function ConsumerInfoCard({ consumer }) {
  if (!consumer) return null;
  const phones = Array.isArray(consumer.phones) ? consumer.phones : [];
  const emails = Array.isArray(consumer.emails) ? consumer.emails : [];
  const rows = [
    { label: 'Name', value: consumer.name },
    { label: 'PAN', value: consumer.pan },
    { label: 'Date of birth', value: consumer.dob },
    { label: 'Gender', value: consumer.gender },
    { label: 'Phone', values: phones },
    { label: 'Email', values: emails },
    { label: 'Voter ID', value: consumer.voterId },
    { label: 'Address', value: consumer.address || (consumer.addresses?.[0] ?? null) },
  ].filter((r) => (r.values ? r.values.length > 0 : Boolean(r.value)));

  if (!rows.length) return null;

  return (
    <div className="rounded-md border border-slate-200 bg-white overflow-hidden">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-100 bg-slate-50">
        <User className="w-3.5 h-3.5 text-slate-500" />
        <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
          Consumer information
        </h4>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2.5 px-3 py-3">
        {rows.map((r) => (
          <div key={r.label} className={r.label === 'Address' ? 'sm:col-span-2' : undefined}>
            <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
              {r.label}
            </p>
            {r.values ? (
              <CollapsibleValueList values={r.values} />
            ) : (
              <p className="text-sm text-slate-900 font-medium mt-0.5 break-words">{r.value}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
