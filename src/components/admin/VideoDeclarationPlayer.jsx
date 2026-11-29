import { useState } from 'react';
import { ExternalLink } from 'lucide-react';

/**
 * Admin review player for customer video declarations.
 * Shows download/open fallback when the browser cannot decode the stream (blink / stuck at 0:00).
 */
export default function VideoDeclarationPlayer({
  src,
  className = 'w-full h-full object-contain',
}) {
  const [failed, setFailed] = useState(false);
  if (!src) return null;

  return (
    <div className="relative min-w-0 w-full h-full flex flex-col">
      <video
        key={src}
        src={src}
        controls
        playsInline
        preload="metadata"
        className={className}
        onError={() => setFailed(true)}
        onLoadedData={() => setFailed(false)}
      />
      {failed ? (
        <div className="absolute inset-x-0 bottom-10 z-10 mx-2 rounded-md border border-amber-200 bg-amber-50/95 px-2.5 py-2 text-[11px] text-amber-950 shadow-sm">
          <p className="font-semibold">This video could not play in the browser.</p>
          <p className="mt-0.5 text-amber-800/90">
            Often caused by an unusual codec or file type. Open or download to review, or ask the
            customer to re-record.
          </p>
          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1.5 inline-flex items-center gap-1 font-semibold text-amber-900 underline underline-offset-2"
          >
            <ExternalLink className="h-3 w-3" />
            Open / Download video
          </a>
        </div>
      ) : null}
    </div>
  );
}
