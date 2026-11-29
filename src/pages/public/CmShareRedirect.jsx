import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import apiClient from '@/lib/api/config';
import { persistUtmAttribution, parseUtmFromSearch } from '@/lib/utils/cmUtm';
import { Spinner } from '@/components/ui/spinner';

/**
 * Public short-link landing: /s/:code → resolve → /login?utm_*
 */
export default function CmShareRedirect() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const trimmed = String(code || '').trim();
      if (!trimmed) {
        setError('Invalid share link');
        return;
      }
      try {
        const response = await apiClient.get(`/public/share/${encodeURIComponent(trimmed)}`);
        if (cancelled) return;
        if (response?.status !== 1 || !response?.data?.redirectPath) {
          setError(response?.message || 'Share link not found');
          return;
        }
        const redirectPath = String(response.data.redirectPath);
        const qIndex = redirectPath.indexOf('?');
        const search = qIndex >= 0 ? redirectPath.slice(qIndex) : '';
        const utm = parseUtmFromSearch(search);
        if (Object.keys(utm).length) persistUtmAttribution(utm);
        navigate(redirectPath.startsWith('/') ? redirectPath : `/${redirectPath}`, { replace: true });
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || 'Share link not found');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [code, navigate]);

  if (error) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3 px-4 text-center">
        <p className="text-sm font-medium text-slate-800">{error}</p>
        <button
          type="button"
          className="text-xs font-semibold text-slate-600 underline underline-offset-2"
          onClick={() => navigate('/login', { replace: true })}
        >
          Go to login
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
      <Spinner className="size-6" />
      <p className="text-xs text-slate-500">Opening secure link…</p>
    </div>
  );
}
