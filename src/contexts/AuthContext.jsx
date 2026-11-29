import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { authAPI } from '@/lib/api';
import { onCustomerSessionCleared } from '@/lib/services/authEvents';
import {
  claimTabLock,
  getOrCreateTabId,
  releaseTabLock,
  startTabLockMonitor,
} from '@/lib/services/singleTabLock';

const AuthContext = createContext(null);

function TabBlockedOverlay({ onUseThisTab }) {
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-white/95 p-6">
      <div className="max-w-md text-center space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Account open in another tab</h2>
        <p className="text-sm text-slate-600">
          Only one browser tab can be active at a time. Close the other tab or continue here.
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

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [tabBlocked, setTabBlocked] = useState(false);
  const tabIdRef = useRef(getOrCreateTabId());

  const claimActiveTab = useCallback(() => {
    claimTabLock('customer', tabIdRef.current);
    setTabBlocked(false);
  }, []);

  const handleTabSuperseded = useCallback(() => {
    setTabBlocked(true);
    setUser(null);
    setIsAuthenticated(false);
  }, []);

  const login = useCallback((userData) => {
    localStorage.removeItem('adminData');
    localStorage.removeItem('adminRole');
    claimActiveTab();
    setUser(userData);
    setIsAuthenticated(true);
  }, [claimActiveTab]);

  const logout = useCallback(async () => {
    try {
      await authAPI.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      releaseTabLock('customer', tabIdRef.current);
      setUser(null);
      setIsAuthenticated(false);
      setTabBlocked(false);
    }
  }, []);

  const updateUser = useCallback((userData) => {
    setUser(userData);
  }, []);

  const checkAuth = useCallback(async () => {
    const applySession = (response) => {
      if (response?.status === 1) {
        localStorage.removeItem('adminData');
        localStorage.removeItem('adminRole');
        claimActiveTab();
        let userData = response.data?.user || response.data;
        if (response.data?.profile) {
          userData = { ...userData, profile: response.data.profile };
        }
        setUser(userData);
        setIsAuthenticated(true);
        return true;
      }
      return false;
    };

    try {
      const response = await authAPI.getCurrentUser();
      if (applySession(response)) return;
    } catch {
      try {
        await authAPI.refreshToken();
        const response = await authAPI.getCurrentUser();
        if (applySession(response)) return;
      } catch {
        /* session fully expired */
      }
    }

    setUser(null);
    setIsAuthenticated(false);
  }, [claimActiveTab]);

  useEffect(() => {
    if (window.location.pathname.startsWith('/admin')) {
      setLoading(false);
      return;
    }
    if (window.location.pathname.startsWith('/verify-selfie')) {
      setLoading(false);
      setUser(null);
      setIsAuthenticated(false);
      return;
    }
    checkAuth().finally(() => setLoading(false));
  }, [checkAuth]);

  useEffect(() => {
    if (!isAuthenticated || window.location.pathname.startsWith('/admin')) return undefined;
    return startTabLockMonitor({
      scope: 'customer',
      tabId: tabIdRef.current,
      onSuperseded: handleTabSuperseded,
    });
  }, [isAuthenticated, handleTabSuperseded]);

  useEffect(() => onCustomerSessionCleared(() => {
    setUser(null);
    setIsAuthenticated(false);
    setTabBlocked(false);
  }), []);

  const value = useMemo(() => ({
    user,
    loading,
    isAuthenticated,
    tabBlocked,
    login,
    logout,
    updateUser,
    checkAuth,
    claimActiveTab,
  }), [user, loading, isAuthenticated, tabBlocked, login, logout, updateUser, checkAuth, claimActiveTab]);

  return (
    <AuthContext.Provider value={value}>
      {children}
      {tabBlocked && <TabBlockedOverlay onUseThisTab={claimActiveTab} />}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
