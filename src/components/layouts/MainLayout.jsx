import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { 
  LayoutDashboard, 
  User, 
  Headphones, 
  Shield, 
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Wallet,
  ChevronLeft,
  ChevronRight,
  Banknote,
  Users,
  Bell,
  Check
} from 'lucide-react';
import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { loanAPI } from '@/lib/api/loan';

import { cn } from "@/lib/utils";
import { preloadRoute } from '@/lib/services/preloader';
import { BRAND_NAME, LOGO_URL, APP_ICON_URL } from '@/config/brand';

function NotificationBell() {
  return null;
}

export default function MainLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Notification State
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activeToast, setActiveToast] = useState(null);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await loanAPI.getNotifications();
      if (res.data?.success) {
        setNotifications(res.data.data.notifications || []);
        setUnreadCount(res.data.data.unreadCount || 0);
      }
    } catch (err) { /* Silently fail */ }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Using dvh for mobile browsers
  const [height, setHeight] = useState('100vh');

  useEffect(() => {
    // Fix for 100vh on mobile browsers
    const setRealHeight = () => {
      setHeight(`${window.innerHeight}px`);
    };
    window.addEventListener('resize', setRealHeight);
    setRealHeight();
    return () => window.removeEventListener('resize', setRealHeight);
  }, []);

  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
    { icon: Wallet, label: 'My Loans', path: '/loan/applications' },
    { icon: Banknote, label: 'Repayment', path: '/repayment' },
    { icon: User, label: 'My Account', path: '/account' },
    { icon: ShieldCheck, label: '2FA Settings', path: '/account/2fa' },
    { icon: Users, label: 'Refer & Earn', path: '/referrals' },
    { icon: Headphones, label: 'Support', path: '/support' },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Close sidebar on route change (mobile)
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  // Prefer login email (bugfix) — display identity matches OTP login
  const displayEmail = user?.email || user?.profile?.personalEmail || '';

  return (
    <div 
      className="bg-background flex overflow-hidden"
      style={{ height: height }}
    >
      {/* Sidebar - Fixed Position */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 transition-all duration-300 flex flex-col",
          "bg-gradient-to-b from-[#0A2E46] via-[#0D3E5E] to-[#061F31] text-white border-r border-[#0D3E5E]",
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
          isCollapsed ? "w-[72px]" : "w-64",
          "lg:m-3 lg:rounded-lg lg:h-[calc(100dvh-1.5rem)] lg:border lg:border-white/10"
        )}
      >
        {/* Banner / Logo Area */}
        <div className={cn(
          "flex items-center h-14 px-4 border-b border-white/10 flex-shrink-0",
          isCollapsed ? "justify-center px-0" : "justify-between"
        )}>
           {!isCollapsed && (
             <div className="rounded-md bg-white px-2.5 py-1">
                <img
                  src={LOGO_URL}
                  alt={BRAND_NAME}
                  className="h-9 w-auto max-w-[160px] object-contain"
                />
             </div>
           )}
           {isCollapsed && (
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-white p-0.5">
                <img src={APP_ICON_URL} alt={BRAND_NAME} className="h-full w-full object-contain" />
             </div>
           )}

           {!isCollapsed && (
             <button 
               onClick={() => setIsCollapsed(true)}
               className="hidden lg:flex w-7 h-7 items-center justify-center rounded-md hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
             >
               <ChevronLeft className="w-4 h-4" />
             </button>
           )}
        </div>

        {isCollapsed && (
          <div className="hidden lg:flex justify-center py-2.5 border-b border-white/5">
             <button 
                onClick={() => setIsCollapsed(false)}
                className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-white/5 text-slate-400 hover:text-white transition-colors"
             >
               <ChevronRight className="w-4 h-4" />
             </button>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto overflow-x-hidden p-2.5 space-y-0.5 scrollbar-none custom-scrollbar">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path || 
                             (item.path !== '/dashboard' && location.pathname.startsWith(item.path));
            return (
              <button
                key={item.path}
                onClick={() => {
                  navigate(item.path);
                  setSidebarOpen(false);
                }}
                disabled={isActive}
                title={isCollapsed ? item.label : undefined}
                onMouseEnter={() => preloadRoute(item.path)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors group relative",
                  isActive 
                    ? "bg-white/10 text-white" 
                    : "text-slate-300 hover:bg-white/5 hover:text-white",
                  isCollapsed && "justify-center px-0"
                )}
              >
                <Icon
                  className={cn(
                    "flex-shrink-0 w-4 h-4",
                    isActive ? "text-teal-300" : "text-slate-400 group-hover:text-slate-200"
                  )} 
                />

                {!isCollapsed && (
                  <span className="truncate text-sm font-medium">
                    {item.label}
                  </span>
                )}
                
                {isCollapsed && (
                  <div className="absolute left-full top-1/2 -translate-y-1/2 ml-3 px-2 py-1 bg-slate-900 text-white text-[10px] font-medium rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 border border-white/10">
                    {item.label}
                  </div>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-2.5 border-t border-white/5 flex-shrink-0">
           {!isCollapsed ? (
             <div className="bg-white/5 border border-white/5 rounded-md px-3 py-2.5 mb-2">
                <div className="flex items-center gap-2.5">
                   <div className="w-8 h-8 rounded-md bg-slate-600/80 border border-white/10 flex items-center justify-center text-white text-sm font-semibold">
                      {(user?.profile?.fullName || user?.fullName)?.charAt(0) || 'U'}
                   </div>
                   <div className="overflow-hidden min-w-0 flex-1">
                      <p className="text-sm font-medium text-white truncate">{user?.profile?.fullName || user?.fullName || 'User'}</p>
                      <p className="text-[10px] text-slate-400 truncate">{displayEmail}</p>
                   </div>
                </div>
             </div>
           ) : (
             <div className="flex justify-center mb-2">
                  <div className="w-8 h-8 rounded-md bg-slate-600/80 border border-white/10 flex items-center justify-center text-white text-sm font-semibold">
                     {(user?.profile?.fullName || user?.fullName)?.charAt(0) || 'U'}
                  </div>
             </div>
           )}

          <button 
            onClick={handleLogout}
            title={isCollapsed ? "Sign Out" : undefined}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors",
              "text-slate-400 hover:bg-red-500/10 hover:text-red-400",
              isCollapsed && "justify-center px-0"
            )}
          >
            <LogOut className="w-4 h-4 flex-shrink-0" />
            {!isCollapsed && <span className="font-medium text-sm">Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content Wrapper - Shifts with Sidebar */}
      <div 
        className={cn(
            "flex-1 flex flex-col min-w-0 h-full overflow-hidden transition-all duration-300",
            isCollapsed ? "lg:ml-[84px]" : "lg:ml-[268px]"
        )}
      >
        <header className="bg-white border-b border-slate-200 flex-none z-30 h-14 flex items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden p-2 -ml-1 rounded-md text-slate-600 hover:bg-slate-100 transition-colors"
                aria-label="Toggle menu"
              >
                {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>

              <div className="flex flex-col">
                <h2 className="text-base font-semibold text-slate-900 tracking-tight leading-tight">
                  {menuItems.find(item => item.path === location.pathname)?.label || 'Dashboard'}
                </h2>
                <p className="text-[10px] text-slate-500 font-medium mt-0.5">
                   Customer Portal
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 relative">
               {activeToast && (
                <div className="absolute top-12 right-0 z-[100] w-72 animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="bg-slate-900 text-white rounded-lg shadow-lg p-3 flex gap-2.5 border border-white/10">
                    <div className="bg-blue-600/20 p-1.5 rounded-md h-fit">
                      <Bell className="w-3.5 h-3.5 text-blue-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-semibold tracking-tight truncate">{activeToast.title}</p>
                      <p className="text-[10px] text-slate-300 font-medium line-clamp-2 mt-0.5">{activeToast.message}</p>
                    </div>
                    <button onClick={() => setActiveToast(null)} className="text-slate-400 hover:text-white transition-colors h-fit p-1">
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>
               )}

               <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-[11px] font-medium text-slate-600">Verified</span>
               </div>

               <div className="w-8 h-8 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-500">
                  <User className="w-4 h-4" />
               </div>
            </div>
        </header>

        <main className="flex-1 overflow-y-auto overflow-x-hidden bg-background">
           <div className="max-w-6xl mx-auto min-h-full px-4 sm:px-6 py-5"> 
             {children}
           </div>
         </main>

        <footer className="bg-white border-t border-slate-200 py-3 px-4 sm:px-6 flex-none z-30">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-1.5">
            <p className="text-xs text-slate-500">
              © 2026 <span className="font-medium text-slate-700">{BRAND_NAME}</span>. All rights reserved.
            </p>
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Shield className="w-3 h-3 text-slate-400" />
              Secure SSL Encrypted
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
