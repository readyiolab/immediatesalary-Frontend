/**
 * Digitap Digi-Sign standalone signing URL (Guide v1.9).
 * Backend stores Digitap docId in application.esign_request_id.
 * Digio e-sign uses esign_signing_url + Web SDK (digioWebSdk) — do not build Digitap URLs for DID docs.
 */
export function isDigioEsignDocId(docId) {
  return /^DID/i.test(String(docId || '').trim());
}
const DEFAULT_SDK_PAGE = 'https://sdk.digitap.ai/e-sign/templateesignprocess.html';

export function buildDigitapEsignStandaloneUrl(docId, options = {}) {
  if (!docId) return null;
  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://loan.immediatesalary.com';
  const redirect =
    options.redirectUrl ||
    import.meta.env.VITE_DIGITAP_ESIGN_REDIRECT_URL ||
    `${origin}/dashboard?esign=success`;
  const errorUrl =
    options.errorUrl ||
    import.meta.env.VITE_DIGITAP_ESIGN_ERROR_URL ||
    `${origin}/dashboard?esign=error`;
  const page = String(
    options.sdkPage || import.meta.env.VITE_DIGITAP_ESIGN_SDK_PAGE || DEFAULT_SDK_PAGE
  ).replace(/\?.*$/, '');
  const params = new URLSearchParams({
    docId: String(docId),
    redirect_url: redirect,
    error_url: errorUrl,
  });
  return `${page}?${params.toString()}`;
}
