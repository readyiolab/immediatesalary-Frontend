import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { adminAPI } from '@/lib/api';
import { onAdminSessionCleared } from '@/lib/services/authEvents';
import { permissionsArrayToMap } from '@/lib/permissionUtils';
import {
  claimTabLock,
  getOrCreateTabId,
  releaseTabLock,
  startTabLockMonitor,
} from '@/lib/services/singleTabLock';

const AdminAuthContext = createContext(null);
AdminAuthContext.displayName = 'AdminAuthContext';

function AdminTabBlockedOverlay({ onUseThisTab }) {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-white/95 p-6">
      <div className="max-w-md text-center space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Admin session open in another tab</h2>
        <p className="text-sm text-slate-600">
          Only one admin tab can be active. Close the other tab or continue here.
        </p>
        <button
          type="button"
          onClick={onUseThisTab}
          className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white"
        >
          Use this tab
        </button>
      </div>
    </div>
  );
}

const normalizeAdminRole = (role) =>
  String(role || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');

function normalizeAdminSession(adminData) {
  if (!adminData) return null;
  const role = normalizeAdminRole(adminData.role || adminData.role_code);
  const permissions = adminData.permissions || [];
  return {
    ...adminData,
    role,
    role_code: role,
    permissions,
    permissionMap: permissions.length ? permissionsArrayToMap(permissions) : adminData.permissionMap || {},
    has_custom_permissions: !!adminData.has_custom_permissions,
  };
}

export const AdminAuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(() => {
    try {
      const stored = localStorage.getItem('adminData');
      return stored ? normalizeAdminSession(JSON.parse(stored)) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(() => {
    try {
      return Boolean(localStorage.getItem('adminData'));
    } catch {
      return false;
    }
  });
  const [tabBlocked, setTabBlocked] = useState(false);
  const tabIdRef = useRef(getOrCreateTabId());

  const claimActiveTab = useCallback(() => {
    claimTabLock('admin', tabIdRef.current);
    setTabBlocked(false);
  }, []);

  const handleTabSuperseded = useCallback(() => {
    setTabBlocked(true);
  }, []);

  const adminLogin = useCallback((adminData) => {
    if (adminData) {
      const normalized = normalizeAdminSession(adminData);
      localStorage.setItem('adminData', JSON.stringify(normalized));
      claimActiveTab();
      setAdmin(normalized);
      setIsAdminAuthenticated(true);
    } else {
      setAdmin(null);
      setIsAdminAuthenticated(false);
    }
  }, [claimActiveTab]);

  const adminLogout = useCallback(async () => {
    try {
      await adminAPI.adminLogout();
    } catch (error) {
      console.error('Admin logout error:', error);
    } finally {
      releaseTabLock('admin', tabIdRef.current);
      localStorage.removeItem('adminData');
      setAdmin(null);
      setIsAdminAuthenticated(false);
      setTabBlocked(false);
    }
  }, []);

  const clearAdminAuth = useCallback(() => {
    localStorage.removeItem('adminData');
    setAdmin(null);
    setIsAdminAuthenticated(false);
  }, []);

  const checkAdminAuth = useCallback(async () => {
    const storedAdminStr = localStorage.getItem('adminData');
    if (!storedAdminStr) {
      setAdmin(null);
      setIsAdminAuthenticated(false);
      setLoading(false);
      return;
    }

    let parsedStoredAdmin = null;
    try {
      parsedStoredAdmin = JSON.parse(storedAdminStr);
    } catch {
      parsedStoredAdmin = null;
    }

    try {
      let response;
      try {
        response = await adminAPI.getProfile();
      } catch (profileErr) {
        const status = profileErr?.status || profileErr?.response?.status;
        if (status === 401) {
          try {
            await adminAPI.adminRefreshToken();
            response = await adminAPI.getProfile();
          } catch (refreshErr) {
            const refreshStatus = refreshErr?.status || refreshErr?.response?.status;
            // Only invalidate if refresh is explicitly rejected as unauthorized/forbidden
            if (refreshStatus === 401 || refreshStatus === 403) {
              localStorage.removeItem('adminData');
              setAdmin(null);
              setIsAdminAuthenticated(false);
              return;
            }
            // Transient failure during refresh (e.g. 429 rate limit, 502/503 server reload) — keep session
            if (parsedStoredAdmin) {
              setAdmin(normalizeAdminSession(parsedStoredAdmin));
              setIsAdminAuthenticated(true);
              claimActiveTab();
              return;
            }
            throw refreshErr;
          }
        } else if (status === 403) {
          localStorage.removeItem('adminData');
          setAdmin(null);
          setIsAdminAuthenticated(false);
          return;
        } else {
          // Non-auth error (e.g. 429 rate limit, network offline, 500 server error)
          // DO NOT LOG OUT! Preserve stored session so reload works seamlessly
          if (parsedStoredAdmin) {
            setAdmin(normalizeAdminSession(parsedStoredAdmin));
            setIsAdminAuthenticated(true);
            claimActiveTab();
            return;
          }
          throw profileErr;
        }
      }

      if (response && response.status === 1) {
        const fresh = response.data || {};
        const merged = normalizeAdminSession({
          ...(parsedStoredAdmin || {}),
          ...fresh,
        });
        localStorage.setItem('adminData', JSON.stringify(merged));
        claimActiveTab();
        setAdmin(merged);
        setIsAdminAuthenticated(true);
      } else {
        // Only clear if server explicitly told us status is 0 with an auth failure
        localStorage.removeItem('adminData');
        setAdmin(null);
        setIsAdminAuthenticated(false);
      }
    } catch (err) {
      const status = err?.status || err?.response?.status;
      if (status === 401 || status === 403) {
        localStorage.removeItem('adminData');
        setAdmin(null);
        setIsAdminAuthenticated(false);
      } else if (parsedStoredAdmin) {
        // Keep user logged in despite temporary network/rate-limit error
        setAdmin(normalizeAdminSession(parsedStoredAdmin));
        setIsAdminAuthenticated(true);
        claimActiveTab();
      }
      console.error('[AdminAuth] Session check failed:', err?.message || err);
    } finally {
      setLoading(false);
    }
  }, [claimActiveTab]);

  useEffect(() => {
    // Customer app routes — never probe /admin/profile (avoids redirect to admin login after customer OTP)
    if (!window.location.pathname.startsWith('/admin')) {
      if (localStorage.getItem('adminData')) {
        localStorage.removeItem('adminData');
        localStorage.removeItem('adminRole');
      }
      setAdmin(null);
      setIsAdminAuthenticated(false);
      setLoading(false);
      return;
    }
    checkAdminAuth();
  }, [checkAdminAuth]);

  useEffect(() => {
    if (!isAdminAuthenticated || !window.location.pathname.startsWith('/admin')) return undefined;
    return startTabLockMonitor({
      scope: 'admin',
      tabId: tabIdRef.current,
      onSuperseded: handleTabSuperseded,
    });
  }, [isAdminAuthenticated, handleTabSuperseded]);

  useEffect(() => onAdminSessionCleared(() => {
    localStorage.removeItem('adminData');
    setAdmin(null);
    setIsAdminAuthenticated(false);
    setTabBlocked(false);
  }), []);

  const value = useMemo(() => ({
    admin,
    loading,
    isAdminAuthenticated,
    tabBlocked,
    adminLogin,
    adminLogout,
    clearAdminAuth,
    checkAdminAuth,
    claimActiveTab,
  }), [admin, loading, isAdminAuthenticated, tabBlocked, adminLogin, adminLogout, clearAdminAuth, checkAdminAuth, claimActiveTab]);

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
      {tabBlocked && <AdminTabBlockedOverlay onUseThisTab={claimActiveTab} />}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAdminAuth must be used within AdminAuthProvider');
  }
  return context;
};
