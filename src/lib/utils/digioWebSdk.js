/**
 * Digio Web SDK (v11) — KYC (KID) and eSign (DID):
 * digio.submit(requestId, identifier, tokenId)
 * Docs: access_token is for SDKs only.
 */

const DIGIO_SDK_SRC = {
  production: 'https://app.digio.in/sdk/v11/digio.js',
  sandbox: 'https://ext.digio.in/sdk/v11/digio.js',
};

function resolveEnvironment() {
  const forced = String(import.meta.env.VITE_DIGIO_ENV || '').toLowerCase();
  if (forced === 'sandbox' || forced === 'production') return forced;
  return 'production';
}

function loadDigioScript(environment = 'production') {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Digio SDK requires a browser'));
  }
  if (typeof window.Digio === 'function') {
    return Promise.resolve(window.Digio);
  }

  const src = DIGIO_SDK_SRC[environment] || DIGIO_SDK_SRC.production;
  const existing = document.querySelector(`script[data-digio-sdk="v11"]`);
  if (existing) {
    return new Promise((resolve, reject) => {
      if (typeof window.Digio === 'function') {
        resolve(window.Digio);
        return;
      }
      existing.addEventListener('load', () => resolve(window.Digio));
      existing.addEventListener('error', () => reject(new Error('Failed to load Digio SDK')));
    });
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.dataset.digioSdk = 'v11';
    script.onload = () => {
      if (typeof window.Digio !== 'function') {
        reject(new Error('Digio SDK loaded but Digio constructor is missing'));
        return;
      }
      resolve(window.Digio);
    };
    script.onerror = () => reject(new Error('Failed to load Digio SDK script'));
    document.head.appendChild(script);
  });
}

/**
 * Digio skip-login URLs must be /#/gateway/login/{id}/{identifier}/{GWT}.
 * Incomplete links land on Authenticate with "Identifier is missing".
 */
export function isValidDigioGatewayLoginUrl(url) {
  const raw = String(url || '').trim();
  if (!raw.startsWith('http://') && !raw.startsWith('https://')) return false;
  const hashIdx = raw.indexOf('#');
  if (hashIdx < 0) return false;
  const hash = raw.slice(hashIdx + 1);
  const match = hash.match(/^\/?gateway\/login\/([^/]+)\/([^/]+)\/([^/?#]+)/i);
  if (!match) return false;
  const [, idSeg, idfSeg, tokSeg] = match;
  if (!idSeg || !idfSeg || !tokSeg) return false;
  if (/%40/i.test(idfSeg)) return false;
  return true;
}

/**
 * Open Digio KYC or eSign via Web SDK when token is present.
 * Prefer digio.submit(requestId, identifier, tokenId) — never open an incomplete URL.
 * @returns {Promise<'sdk'|'redirect'|null>}
 */
export async function openDigioSession({
  requestId,
  identifier,
  tokenId,
  accessUrl,
  redirectUrl,
  logo,
  onSuccess,
  onError,
} = {}) {
  const entityId = String(requestId || '').trim();
  const idf = String(identifier || '').trim();
  const gwt = String(tokenId || '').trim();
  const fallbackUrl = String(accessUrl || '').trim();

  if (entityId && idf && gwt) {
    const environment = resolveEnvironment();
    const DigioCtor = await loadDigioScript(environment);

    await new Promise((resolve, reject) => {
      let settled = false;
      const finish = (fn, arg) => {
        if (settled) return;
        settled = true;
        fn(arg);
      };

      try {
        const digio = new DigioCtor({
          environment,
          logo: logo || undefined,
          is_redirection_approach: Boolean(redirectUrl),
          redirect_url: redirectUrl || undefined,
          callback: (response) => {
            if (response && Object.prototype.hasOwnProperty.call(response, 'error_code') && response.error_code) {
              const message =
                response.message || response.error_message || `Digio error ${response.error_code}`;
              onError?.(message, response);
              finish(reject, new Error(message));
              return;
            }
            onSuccess?.(response);
            finish(resolve, response);
          },
        });
        digio.init();
        digio.submit(entityId, idf, gwt);
      } catch (err) {
        finish(reject, err);
      }
    });

    return 'sdk';
  }

  if (fallbackUrl && isValidDigioGatewayLoginUrl(fallbackUrl) && typeof window !== 'undefined') {
    window.location.assign(fallbackUrl);
    return 'redirect';
  }

  return null;
}

/** @deprecated Use openDigioSession */
export async function openDigioKycSession(opts = {}) {
  return openDigioSession(opts);
}

export default openDigioSession;