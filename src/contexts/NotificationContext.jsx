import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { adminAPI } from '@/lib/api/admin';
import socketService from '@/lib/services/socketService';
import { useAdminAuth } from './AdminAuthContext';
import { useAuth } from './AuthContext';
import { X, Bell, RefreshCw } from 'lucide-react';

const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const { admin } = useAdminAuth();
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toasts, setToasts] = useState([]);
  const [applicationUpdate, setApplicationUpdate] = useState(null);

  const fetchNotifications = useCallback(async () => {}, []);
  const markAsRead = useCallback(async () => {}, []);
  const markAllAsRead = useCallback(async () => {}, []);

  const toast = useCallback((title, message, duration = 5000) => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, title, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, duration);
  }, []);

  useEffect(() => {
    window.__appToast = (title, message, duration) => toast(title, message, duration);
    return () => {
      delete window.__appToast;
    };
  }, [toast]);

  useEffect(() => {
    // 🛡️ ADMIN SOCKET CONNECTION
    if (admin?.id) {
      const adminRole = admin.role_code || admin.role;
      socketService.connect({ adminId: admin.id, roleCode: adminRole });

      return () => {
        socketService.disconnect();
      };
    }

    // 👤 USER SOCKET CONNECTION
    if (user?.id) {
      socketService.connect({ userId: user.id });

      const handleStatusUpdate = (update) => {
        setApplicationUpdate(update);
        toast('Status Updated', `Your application ${update.appNumber} is now ${update.newStatus.replace(/_/g, ' ')}`);
      };

      socketService.on('status_update', handleStatusUpdate);

      return () => {
        socketService.off('status_update', handleStatusUpdate);
        socketService.disconnect();
      };
    }
  }, [admin?.id, admin?.role, admin?.role_code, user?.id, toast]);

  const value = useMemo(() => ({
    notifications,
    unreadCount,
    applicationUpdate,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    toast,
    toasts
  }), [notifications, unreadCount, applicationUpdate, fetchNotifications, markAsRead, markAllAsRead, toast, toasts]);

  return (
    <NotificationContext.Provider value={value}>
      {children}
      {/* Global Toast Container */}
      <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[100] w-full max-w-sm pointer-events-none px-4 space-y-3">
        {toasts.map(t => (
          <div 
            key={t.id} 
            className="bg-slate-900 text-white shadow-2xl p-4 flex gap-3 border border-slate-700 animate-in fade-in slide-in-from-top-4 duration-300 pointer-events-auto"
          >
            <div className="bg-blue-600/20 p-2 h-fit flex items-center justify-center">
              <Bell className="w-5 h-5 text-blue-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{t.title}</p>
              <p className="text-xs text-slate-300 line-clamp-2 mt-0.5">{t.message}</p>
            </div>
            <button 
              onClick={() => setToasts(prev => prev.filter(toast => toast.id !== t.id))}
              className="text-slate-500 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
