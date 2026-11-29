import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import VideoDeclaration from '@/components/offer/VideoDeclaration';
import { publicVideoDeclarationAPI } from '@/lib/api/publicVideoDeclaration';

export default function PublicVideoDeclarationPage() {
  const { token } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [meta, setMeta] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const load = useCallback(async () => {
    if (!token) {
      setError('Invalid link');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await publicVideoDeclarationAPI.getLink(token);
      if (res?.status !== 1) throw new Error(res?.message || 'Invalid link');
      setMeta(res.data);
      if (res.data?.alreadySubmitted) setDone(true);
    } catch (err) {
      setError(err.message || 'This video declaration link is invalid or expired.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const handleVideoReady = async (file) => {
    if (!token || !file) return;
    setSubmitting(true);
    setError('');
    try {
      const uploadRes = await publicVideoDeclarationAPI.upload(token, file);
      const videoUrl = uploadRes?.data?.videoUrl;
      if (!videoUrl) throw new Error(uploadRes?.message || 'Upload failed');
      const submitRes = await publicVideoDeclarationAPI.submit(token, videoUrl);
      if (submitRes?.status !== 1) throw new Error(submitRes?.message || 'Submit failed');
      setDone(true);
    } catch (err) {
      setError(err.message || 'Could not submit video. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-slate-500" />
      </div>
    );
  }

  if (error && !meta) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md w-full rounded-xl border bg-white p-6 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <h1 className="text-lg font-semibold text-slate-900">Link unavailable</h1>
          <p className="text-sm text-slate-600">{error}</p>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md w-full rounded-xl border bg-white p-6 text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
          <h1 className="text-lg font-semibold text-slate-900">Video submitted</h1>
          <p className="text-sm text-slate-600">
            Thank you{meta?.customerName ? `, ${meta.customerName}` : ''}. Your video declaration for{' '}
            {meta?.applicationRef || 'your loan'} has been received and is awaiting verification.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-6 px-4">
      <div className="max-w-xl mx-auto space-y-4">
        <div className="rounded-xl border bg-white p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
            <Video className="w-4 h-4 text-slate-600" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-slate-900">Video declaration</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {meta?.customerName || 'Customer'} · {meta?.applicationRef || 'Application'}
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              Link expires {meta?.expiresAt ? new Date(meta.expiresAt).toLocaleString('en-IN') : 'soon'}
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="rounded-xl border bg-white p-4">
          <VideoDeclaration
            customerName={meta?.customerName}
            sanctionDate={meta?.sanctionDate}
            loanAmount={meta?.loanAmount}
            repayAmount={meta?.repayAmount}
            repayDate={meta?.repayDate}
            onVideoReady={handleVideoReady}
          />
        </div>

        {submitting && (
          <div className="text-center text-sm text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Uploading and submitting…
          </div>
        )}

        <div className="text-center">
          <Button variant="ghost" size="sm" onClick={load} disabled={submitting}>
            Refresh status
          </Button>
        </div>
      </div>
    </div>
  );
}
