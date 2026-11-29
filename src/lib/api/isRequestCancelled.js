/**
 * True for superseded/aborted requests — not real API failures.
 * Covers TanStack CancelledError (two L's), axios CanceledError (one L), and AbortController.
 */
export function isRequestCancelled(err) {
  if (!err) return false;
  const name = String(err.name || '');
  if (
    name === 'CancelledError' ||
    name === 'CanceledError' ||
    name === 'AbortError'
  ) {
    return true;
  }
  if (err.code === 'ERR_CANCELED' || Boolean(err.__CANCEL__)) return true;
  return /cancel+ed/i.test(String(err.message || ''));
}
