import { BadgeCheck } from 'lucide-react';
import { useApplicationContext } from '@/components/admin/application-details/context/ApplicationContext';
import { pickSelfieDisplayUrl } from '@/lib/utils/media';
import { getOptimizedUrl } from '@/lib/services/cloudinaryUpload';
import { isPanVerified } from '@/lib/utils/staffVerificationGates';
import { getSalaryDay } from '@/lib/utils/salaryRepaymentDates';
import { cn } from '@/lib/utils';
import { EMPTY } from './DetailTable';

function formatDob(value) {
  if (!value) return null;
  const m = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
}

function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return (parts[0]?.slice(0, 2) || 'CU').toUpperCase();
}

function Field({ label, value, mono = false, suffix = null, className }) {
  const empty = value == null || value === '';
  return (
    <div className={cn('min-w-0', className)}>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p
        className={cn(
          'mt-0.5 flex items-center gap-1 text-[12.5px] font-semibold text-slate-900 min-w-0',
          mono && !empty && 'font-mono tabular-nums',
          empty && 'font-normal italic text-slate-400'
        )}
      >
        <span className="truncate" title={empty ? undefined : String(value)}>
          {empty ? EMPTY : value}
        </span>
        {!empty && suffix}
      </p>
    </div>
  );
}

export default function CustomerProfileCard() {
  const { data, userData, loanApp, selfie, kyc_details } = useApplicationContext();
  const profile = data?.profile || userData?.profile || {};

  const name = profile.full_name || userData?.full_name || '';
  const email = profile.personal_email || userData?.personal_email || userData?.email || '';
  const selfieSrc = getOptimizedUrl(pickSelfieDisplayUrl({ selfie: selfie || data?.selfie }), { width: 120 });
  const customerCode =
    profile.customer_code || userData?.customer_code || loanApp?.customer_code || data?.profile?.customer_code;
  const aadhaarMasked =
    kyc_details?.aadhaar_number_masked || data?.kyc_details?.aadhaar_number_masked || null;
  const pan = profile.pancard || userData?.pancard || null;
  const panOk = isPanVerified({ userData, panVerification: data?.pan_verification });
  const gender = profile.gender
    ? profile.gender.charAt(0).toUpperCase() + profile.gender.slice(1)
    : null;

  return (
    <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-3 px-3.5 py-3 border-b border-slate-100">
        {selfieSrc ? (
          <img
            src={selfieSrc}
            alt="Customer"
            className="h-12 w-12 shrink-0 rounded-full object-cover border border-slate-200"
          />
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white text-sm font-bold">
            {initials(name)}
          </div>
        )}
        <div className="min-w-0">
          <p className="text-[13px] font-bold uppercase tracking-wide text-slate-900 truncate" title={name}>
            {name || EMPTY}
          </p>
          <p className="text-[11.5px] text-slate-500 truncate" title={email}>
            {email || EMPTY}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 px-3.5 py-3">
        <Field label="Gender" value={gender} />
        <Field label="Date of Birth" value={formatDob(profile.dob)} mono />
        <Field label="Phone Number" value={userData?.mobile || profile.mobile} mono />
        <Field label="Customer Id" value={customerCode} mono />
        <Field label="City" value={profile.city} />
        <Field label="State" value={profile.state} />
        <Field label="Aadhaar Card" value={aadhaarMasked} mono />
        <Field
          label="PAN"
          value={pan}
          mono
          suffix={panOk ? <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> : null}
        />
        <Field label="Salary Day" value={getSalaryDay(profile.next_salary_date)} mono />
      </div>
    </section>
  );
}
