import React, { useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import MainLayout from '@/components/layouts/MainLayout';
import { CheckCircle2, XCircle } from 'lucide-react';

/**
 * Mock Easebuzz hosted checkout for local/dev (EASEBUZZ_MOCK_MODE or missing key).
 * Simulates success by hitting SURL with a mock payload when the backend is available,
 * or simply redirects the user back to repayments.
 */
export default function MockPayPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const txnid = params.get('txnid') || '';
  const access = params.get('access') || '';

  const title = useMemo(
    () => (txnid || access ? 'Mock Easebuzz checkout' : 'Mock payment'),
    [txnid, access]
  );

  return (
    <MainLayout>
      <div className="max-w-md mx-auto py-12 px-4 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-lg bg-amber-50 flex items-center justify-center">
          <CheckCircle2 className="w-7 h-7 text-amber-600" />
        </div>
        <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
        <p className="text-sm text-slate-500">
          Live Easebuzz is not configured (mock mode). In production, customers are redirected to
          pay.easebuzz.in / testpay.easebuzz.in.
        </p>
        {txnid && (
          <p className="text-xs font-mono text-slate-400 break-all">txnid: {txnid}</p>
        )}
        <div className="flex flex-col gap-2 pt-2">
          <Button
            className="w-full bg-emerald-600 hover:bg-emerald-700"
            onClick={() => navigate(`/repayment?payment=success&txnid=${encodeURIComponent(txnid)}`)}
          >
            Simulate success
          </Button>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => navigate(`/repayment?payment=failed&txnid=${encodeURIComponent(txnid)}`)}
          >
            <XCircle className="w-4 h-4 mr-2" />
            Simulate failure
          </Button>
        </div>
      </div>
    </MainLayout>
  );
}
