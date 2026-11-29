import axios from 'axios';
import { decryptPayload, isEncryptedWireString } from '../services/encryptionUtil';
import { getApiErrorMessage } from '../apiErrorMessage';
import { notifyAdminSessionCleared, notifyCustomerSessionCleared } from '../services/authEvents';
import { configureApiGetCache } from './apiGetCache';
import {
  getBrePolicyVaultToken,
  clearBrePolicyVaultToken,
  urlNeedsBrePolicyVault,
} from '../services/brePolicyVault';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

const isPasswordlessSelfieFlow = () =>
  typeof window !== 'undefined' && window.location.pathname.startsWith('/verify-selfie');

const isPublicDocumentFlow = () =>
  typeof window !== 'undefined' &&
  (window.location.pathname.startsWith('/upload-docs') ||
    window.location.pathname.startsWith('/video-declaration'));

const isMagicSelfieRequest = (url = '') =>
  url.includes('/kyc/selfie/magic-verify') || url.includes('/kyc/selfie/magic-upload');

const isPublicDocumentRequest = (url = '') =>
  url.includes('/public/document-requests') ||
  url.includes('/public/video-declaration');

const isPublicShareRequest = (url = '') =>
  url.includes('/public/share/');

// Create axios instance with credentials to send cookies
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // 30-second safety timeout to prevent hanging indefinitely
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // CRITICAL: This sends cookies (including HTTP-only cookies) with every request
});

// Request interceptor - no need to manually add tokens since they're in HTTP-only cookies
apiClient.interceptors.request.use(
  (config) => {
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      if (config.headers) {
        delete config.headers['Content-Type'];
      }
    }
    const url = config.url || '';
    if (urlNeedsBrePolicyVault(url)) {
      const vaultToken = getBrePolicyVaultToken();
      if (vaultToken) {
        config.headers = config.headers || {};
        config.headers['X-BRE-Policy-Vault'] = vaultToken;
      }
    }
    config.headers = config.headers || {};
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

const isSessionSuperseded = (errorData = {}) =>
  errorData?.code === 'SESSION_SUPERSEDED' ||
  errorData?.errors?.code === 'SESSION_SUPERSEDED' ||
  /logged in elsewhere/i.test(errorData?.message || '');

const redirectToLogin = (isAdmin, reason = 'session_expired') => {
  const query = reason === 'elsewhere' ? '?reason=elsewhere' : '';
  if (isAdmin) {
    localStorage.removeItem('adminData');
    localStorage.removeItem('adminRole');
    notifyAdminSessionCleared(reason);
    window.location.href = `/admin/login${query}`;
  } else {
    notifyCustomerSessionCleared(reason);
    window.location.href = `/login${query}`;
  }
};

// Response interceptor for error handling
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });

  failedQueue = [];
};

apiClient.interceptors.response.use(
  async (response) => {
    // If it's a blob, return the full response so we can access headers (like filename)
    if (response.config.responseType === 'blob') {
        return response;
    }
    let responseData = response.data;
    
    if (responseData && typeof responseData.data === 'string' && isEncryptedWireString(responseData.data)) {
        try {
            responseData = await decryptPayload(responseData.data);
        } catch (err) {
            console.error('[API] Failed to decrypt response payload:', err);
        }
    }
    
    return responseData;
  },
  async (error) => {
    const originalRequest = error.config;
    // Request never left the browser (e.g. body could not be serialized): nothing to refresh or retry.
    if (!originalRequest) {
      return Promise.reject({ message: error?.message || 'Request failed. Please try again.' });
    }

    // Don't retry base auth endpoints (login, register, refresh)
    // We ALLOW /auth/me and /admin/dashboard to trigger refresh because they are session checks
    const isAuthEndpoint =
      originalRequest.url?.includes('/auth/login') ||
      originalRequest.url?.includes('/auth/register') ||
      originalRequest.url?.includes('/auth/logout') ||
      originalRequest.url?.includes('/auth/token/refresh') ||
      originalRequest.url?.includes('/admin/auth/login') ||
      originalRequest.url?.includes('/admin/auth/2fa/') ||
      originalRequest.url?.includes('/admin/auth/logout') ||
      originalRequest.url?.includes('/admin/auth/token/refresh');

    // Magic selfie retake or public document upload — public, no login or token refresh
    if (
      isMagicSelfieRequest(originalRequest.url) ||
      isPasswordlessSelfieFlow() ||
      isPublicDocumentRequest(originalRequest.url) ||
      isPublicShareRequest(originalRequest.url) ||
      isPublicDocumentFlow()
    ) {
      const errorData = error.response?.data || error;
      return Promise.reject({
        ...errorData,
        message: getApiErrorMessage({ ...errorData, response: error.response }, 'Request failed. Please try again.'),
        errors: errorData.errors || {},
      });
    }

    // Handle 401 - Unauthorized
    if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      const errorData = error.response?.data || {};
      const onAdminSite =
        typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
      const isAdminRequest =
        onAdminSite ||
        (originalRequest.url?.includes('/admin/') &&
          !originalRequest.url?.includes('/admin/auth/login'));

      if (isSessionSuperseded(errorData)) {
        if (
          !window.location.pathname.includes('/login') &&
          !window.location.pathname.includes('/register') &&
          !window.location.pathname.startsWith('/verify-selfie') &&
          !window.location.pathname.startsWith('/upload-docs')
        ) {
          redirectToLogin(isAdminRequest, 'elsewhere');
        }
        return Promise.reject(errorData);
      }

      console.warn(`[API] 401 Unauthorized for: ${originalRequest.url}. Attempting token refresh...`);
      
      if (isRefreshing) {
        console.log(`[API] Already refreshing, queuing request: ${originalRequest.url}`);
        // If already refreshing, queue this request
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => {
            console.log(`[API] Retrying queued request: ${originalRequest.url}`);
            return apiClient(originalRequest);
          })
          .catch(err => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshPath = isAdminRequest
          ? '/admin/auth/token/refresh'
          : '/auth/token/refresh';

        console.log(`[API] Calling refresh token endpoint: ${refreshPath}`);
        await axios.post(`${API_BASE_URL}${refreshPath}`, {}, { withCredentials: true });

        console.log('[API] Refresh successful. Retrying original request...');
        processQueue(null, null);
        isRefreshing = false;

        // Retry the original request
        return apiClient(originalRequest);
      } catch (refreshError) {
        const status = refreshError.response?.status || 'unknown';
        const refreshMsg = refreshError.response?.data?.message || refreshError.message || '';
        const refreshData = refreshError.response?.data || {};
        console.error(`[API] Token refresh failed (${status}):`, refreshMsg);
        
        processQueue(refreshError, null);
        isRefreshing = false;

        const isSessionProbe =
          originalRequest.url?.includes('/auth/me') ||
          originalRequest.url?.includes('/admin/profile');

        if (isSessionSuperseded(refreshData)) {
          if (
            !window.location.pathname.includes('/login') &&
            !window.location.pathname.includes('/register') &&
            !window.location.pathname.startsWith('/verify-selfie')
          ) {
            redirectToLogin(isAdminRequest, 'elsewhere');
          }
          return Promise.reject(refreshData);
        }

        // Let auth contexts handle failed session probes (avoid hard redirect race)
        if (isSessionProbe) {
          return Promise.reject(refreshError);
        }

        const isAdminPage = window.location.pathname.startsWith('/admin');
        const isAdminRequest =
          originalRequest.url?.includes('/admin/') &&
          !originalRequest.url?.includes('/admin/auth/login');

        // Stale admin API call on customer pages — clear local admin state only, no redirect
        if (isAdminRequest && !isAdminPage) {
          localStorage.removeItem('adminData');
          localStorage.removeItem('adminRole');
          notifyAdminSessionCleared();
          return Promise.reject(refreshError);
        }

        const refreshStatus = refreshError.response?.status;
        const isAuthExpiration = refreshStatus === 401 || refreshStatus === 403;

        // Only redirect to login if the session is genuinely expired/invalid (401/403)
        // Never redirect on 429 (rate limit), 5xx (server error), or network disconnects
        if (
          isAuthExpiration &&
          !window.location.pathname.includes('/login') &&
          !window.location.pathname.includes('/register') &&
          !window.location.pathname.startsWith('/verify-selfie')
        ) {
          redirectToLogin(isAdminPage, 'session_expired');
        }

        return Promise.reject(refreshError);
      }
    }

    // For auth endpoints with 401, just reject (user is not authenticated)
    if (error.response?.status === 401 && isAuthEndpoint) {
      let errorData = error.response?.data || {};
      if (errorData && typeof errorData.data === 'string' && isEncryptedWireString(errorData.data)) {
        try {
          errorData = await decryptPayload(errorData.data);
        } catch (decryptErr) {
          console.error('[API] Failed to decrypt auth error payload:', decryptErr);
          errorData = { status: 0, message: '' };
        }
      }
      const isAdminLogin = originalRequest.url?.includes('/admin/auth/login');
      const fallback = isAdminLogin
        ? 'Incorrect email or password. Please try again.'
        : 'Your session has expired. Please sign in again.';
      return Promise.reject({
        ...errorData,
        status: 401,
        message: getApiErrorMessage({ ...errorData, response: error.response }, fallback),
        errors: errorData.errors || {},
      });
    }

    // Handle 403 - Forbidden
    if (error.response?.status === 403) {
      const errorData = error.response?.data || {};
      if (errorData.code === 'BRE_VAULT_REQUIRED') {
        clearBrePolicyVaultToken();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('bre-vault-locked'));
        }
        return Promise.reject({
          ...errorData,
          message: errorData.message || 'Vault password required',
        });
      }
      const msg = String(errorData.message || '');
      const isAdminPage = window.location.pathname.startsWith('/admin');
      const isAdminRequest = originalRequest.url?.includes('/admin/');

      if (isAdminRequest && !isAdminPage) {
        localStorage.removeItem('adminData');
        localStorage.removeItem('adminRole');
        notifyAdminSessionCleared();
        return Promise.reject(errorData);
      }

      if (isAdminPage) {
        // Role-limited action (e.g. super_admin only) — do not log the whole admin out
        if (/super admin/i.test(msg)) {
          return Promise.reject(errorData);
        }

        const isSessionFailure =
          /admin access required/i.test(msg) ||
          /authentication required/i.test(msg) ||
          /access token required/i.test(msg) ||
          /admin account not found/i.test(msg) ||
          /admin account is not active/i.test(msg);

        if (isSessionFailure) {
          console.warn('[API] Admin session invalid:', msg);
          localStorage.removeItem('adminData');
          localStorage.removeItem('adminRole');
          notifyAdminSessionCleared();
          window.location.href = '/admin/login?error=forbidden';
          return Promise.reject(errorData);
        }

        return Promise.reject(errorData);
      }
    }

    // Return error with full response data for better error handling
    let errorData = error.response?.data || error;

    // When responseType was 'blob', a server error returns a Blob containing the JSON error payload
    if (typeof Blob !== 'undefined' && errorData instanceof Blob) {
      try {
        const text = await errorData.text();
        errorData = JSON.parse(text);
      } catch {
        errorData = { message: 'Request failed. Please try again.' };
      }
    }

    // Decrypt error payload if encrypted
    if (errorData && typeof errorData.data === 'string' && isEncryptedWireString(errorData.data)) {
        try {
            errorData = await decryptPayload(errorData.data);
        } catch (err) {
            console.error('[API] Failed to decrypt error payload:', err);
        }
    }

    if (error.response?.status === 429) {
        const retryAfter = error.response.data?.retryAfter || error.response.headers?.['retry-after'] || 'some time';
        return Promise.reject({
            ...errorData,
            status: 429,
            message: getApiErrorMessage(
              { ...errorData, retryAfter, response: error.response },
              `Too many requests. Please wait ${retryAfter} before trying again.`
            ),
            retryAfter
        });
    }

    return Promise.reject({
      ...errorData,
      status: error.response?.status,
      message: getApiErrorMessage({ ...errorData, response: error.response }),
      errors: errorData.errors || {}
    });
  }
);

// Central GET caching keeps existing API modules and request semantics intact.
// Writes invalidate the shared cache; callers may pass { forceRefresh: true }.
configureApiGetCache(apiClient);

export default apiClient;
