import { useState, useCallback, useRef } from 'react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { Button } from '@/components/ui/button';
import { Copy, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { canShareCmUtmLink } from '@/lib/utils/cmUtm';
import { adminAPI } from '@/lib/api';

/**
 * Compact Copy link control — copies Razorpay-style short URL `/s/{code}`.
 */
export default function CmShareLinkCard({ className = '', onError } = {}) {
  const { admin } = useAdminAuth();
  const [linkCopied, setLinkCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const cachedShortUrl = useRef('');

  const show = canShareCmUtmLink(admin);

  const resolveShortUrl = useCallback(async () => {
    if (cachedShortUrl.current) return cachedShortUrl.current;
    const response = await adminAPI.getMyShareLink();
    if (response?.status !== 1 || !response?.data?.code) {
      throw new Error(response?.message || 'Could not create share link');
    }
    const shortPath = response.data.shortPath || `/s/${response.data.code}`;
    const url = `${window.location.origin}${shortPath.startsWith('/') ? shortPath : `/${shortPath}`}`;
    cachedShortUrl.current = url;
    return url;
  }, []);

  const copyCmShareLink = useCallback(async () => {
    if (!show || busy) return;
    setBusy(true);
    try {
      const shortUrl = await resolveShortUrl();
      await navigator.clipboard.writeText(shortUrl);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      onError?.('Could not copy link. Please try again.');
    } finally {
      setBusy(false);
    }
  }, [show, busy, resolveShortUrl, onError]);

  if (!show) return null;

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={copyCmShareLink}
      disabled={busy}
      title="Copy your short customer login link"
      className={cn('h-8 gap-1.5 text-[12px] border-slate-300 px-2.5', className)}
    >
      {linkCopied ? (
        <Check className="h-3.5 w-3.5 text-emerald-600" />
      ) : (
        <Copy className="h-3.5 w-3.5 text-slate-600" />
      )}
      <span className="hidden sm:inline">{linkCopied ? 'Copied' : busy ? '…' : 'Copy link'}</span>
    </Button>
  );
}
