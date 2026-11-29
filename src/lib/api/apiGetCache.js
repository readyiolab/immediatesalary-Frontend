import { queryClient } from './queryClient';
import { isRequestCancelled } from './isRequestCancelled';

const API_GET_QUERY_PREFIX = ['api-get'];
const VOLATILE_PARAM_NAMES = new Set(['t', '_t', '_ts', 'timestamp', 'cachebust', 'nonce']);
const NEVER_CACHE_PATHS = [
  /\/auth\//i,
  /\/admin\/profile(?:\/|$)/i,
  /\/upload\//i,
  /\/public\/document-requests(?:\/|$)/i,
  /\/(?:health|poll|progress)(?:\/|$)/i,
  /\/esign(?:\/|$)/i,
];

function stableValue(value) {
  if (value instanceof URLSearchParams) {
    return [...value.entries()].sort(([aKey, aValue], [bKey, bValue]) =>
      aKey.localeCompare(bKey) || aValue.localeCompare(bValue)
    );
  }
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(stableValue);
  if (value && typeof value === 'object') {
    return Object.keys(value)
      .sort()
      .reduce((result, key) => {
        result[key] = stableValue(value[key]);
        return result;
      }, {});
  }
  return value;
}

function getSessionPartition() {
  if (typeof localStorage === 'undefined') return 'browser';
  try {
    const admin = JSON.parse(localStorage.getItem('adminData') || 'null');
    const adminId = admin?.id || admin?.adminId || admin?.admin_id;
    if (adminId) return `admin:${adminId}`;

    const customer = JSON.parse(localStorage.getItem('user') || 'null');
    const customerId = customer?.id || customer?.userId || customer?.user_id;
    if (customerId) return `customer:${customerId}`;
  } catch {
    // A malformed local session must not prevent the API request from running.
  }
  return 'anonymous';
}

function containsVolatileParams(params) {
  if (!params) return false;
  const entries = params instanceof URLSearchParams
    ? [...params.entries()]
    : Object.entries(params);
  return entries.some(([key]) => VOLATILE_PARAM_NAMES.has(String(key).toLowerCase()));
}

function urlHasVolatileParams(url) {
  const query = String(url || '').split('?')[1];
  if (!query) return false;
  return [...new URLSearchParams(query).keys()].some((key) =>
    VOLATILE_PARAM_NAMES.has(key.toLowerCase())
  );
}

function shouldCacheGet(url, config = {}) {
  if (config.cache === false || config.noCache || config.signal) return false;
  if (config.responseType && config.responseType !== 'json') return false;
  if (containsVolatileParams(config.params) || urlHasVolatileParams(url)) return false;

  const path = String(url || '').split('?')[0];
  return !NEVER_CACHE_PATHS.some((pattern) => pattern.test(path));
}

function makeApiGetQueryKey(url, config = {}) {
  return [
    ...API_GET_QUERY_PREFIX,
    getSessionPartition(),
    String(config.baseURL || ''),
    String(url || ''),
    JSON.stringify(stableValue(config.params || {})),
    String(config.responseType || 'json'),
  ];
}

function requestConfigWithoutCacheFlags(config = {}) {
  const next = { ...config };
  delete next.cache;
  delete next.noCache;
  delete next.forceRefresh;
  return next;
}

/** Mark cached GETs stale without cancelling in-flight fetchQuery callers. */
export function invalidateApiGetCache() {
  return queryClient.invalidateQueries({
    queryKey: API_GET_QUERY_PREFIX,
    refetchType: 'none',
  });
}

export function clearApiGetCache() {
  // Drop idle cached GETs after writes, but do not abort in-flight refetches
  // (e.g. application detail refresh right after punch / status update).
  queryClient.removeQueries({ queryKey: API_GET_QUERY_PREFIX, type: 'inactive' });
  void queryClient.invalidateQueries({
    queryKey: API_GET_QUERY_PREFIX,
    refetchType: 'none',
  });
}

export function configureApiGetCache(apiClient) {
  const originalGet = apiClient.get.bind(apiClient);

  apiClient.get = (url, config = {}) => {
    if (!shouldCacheGet(url, config)) {
      const requestConfig = requestConfigWithoutCacheFlags(config);
      return originalGet(url, requestConfig);
    }

    const queryKey = makeApiGetQueryKey(url, config);
    const forceRefresh = config.forceRefresh === true;
    const requestConfig = requestConfigWithoutCacheFlags(config);

    // Do not removeQueries before fetch — that cancels in-flight GETs with CancelledError.
    return queryClient
      .fetchQuery({
        queryKey,
        queryFn: () => originalGet(url, requestConfig),
        staleTime: forceRefresh ? 0 : Infinity,
        gcTime: Infinity,
        retry: false,
      })
      .catch((err) => {
        if (!isRequestCancelled(err)) throw err;
        // Superseded RQ query — still fulfill the caller with a direct network GET.
        return originalGet(url, requestConfig);
      });
  };

  const invalidateAfterWrite = (methodName) => {
    const originalMethod = apiClient[methodName].bind(apiClient);
    apiClient[methodName] = (...args) => originalMethod(...args).then((result) => {
      clearApiGetCache();
      return result;
    });
  };

  ['post', 'put', 'patch', 'delete'].forEach(invalidateAfterWrite);
}
