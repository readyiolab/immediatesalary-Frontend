import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Suspense } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { adminHomePath } from '@/config/adminNavigation';
import { lazyWithRetry as lazy } from '@/lib/lazyWithRetry';

/** Retired admin screens: quiet redirect home (no access-denied toast). */
function RetiredAdminPageRedirect() {
  const { admin } = useAdminAuth();
  return <Navigate to={adminHomePath(admin?.role_code || admin?.role)} replace />;
}

/** Public /register → /login while keeping ?ref= / utm_* query params */
function RegisterRedirect() {
  const location = useLocation();
  return <Navigate to={`/login${location.search || ''}`} replace />;
}

const BrePolicyVaultGate = lazy(() => import('@/components/admin/BrePolicyVaultGate'));

// User Pages (Auth)
const Login = lazy(() => import('@/pages/auth/Login'));
const Setup2FA = lazy(() => import('@/pages/auth/Setup2FA'));
const VerifySelfie = lazy(() => import('@/pages/auth/VerifySelfie'));
const PrivacyPolicy = lazy(() => import('@/pages/legal/PrivacyPolicy'));
const TermsAndConditions = lazy(() => import('@/pages/legal/TermsAndConditions'));
const LoanAgreement = lazy(() => import('@/pages/legal/LoanAgreement'));
const CustomerDocumentUploadPage = lazy(() => import('@/pages/public/CustomerDocumentUploadPage'));
const PublicVideoDeclarationPage = lazy(() => import('@/pages/public/PublicVideoDeclarationPage'));
const CmShareRedirect = lazy(() => import('@/pages/public/CmShareRedirect'));
const ReferralRedirect = lazy(() => import('@/pages/public/ReferralRedirect'));

// User Pages (Features)
const Dashboard = lazy(() => import('@/pages/user/Dashboard'));
const LoanApplications = lazy(() => import('@/pages/user/LoanApplications'));
const Documents = lazy(() => import('@/pages/user/Documents'));
const Account = lazy(() => import('@/pages/user/Account'));
const LoanEligibility = lazy(() => import('@/pages/user/LoanEligibility'));
const LoanRepayment = lazy(() => import('@/pages/user/LoanRepayment'));
const Referrals = lazy(() => import('@/pages/user/Referrals'));
const Support = lazy(() => import('@/pages/user/Support'));

// Admin Pages
const AdminLogin = lazy(() => import('@/pages/admin/AdminLogin'));
const AdminDashboard = lazy(() => import('@/pages/admin/AdminDashboard'));
const AdminApplications = lazy(() => import('@/pages/admin/AdminApplications'));
const AdminRepayments = lazy(() => import('@/pages/admin/AdminRepayments'));
const AdminDisbursalSheet = lazy(() => import('@/pages/admin/AdminDisbursalSheet'));
const AdminReconciliation = lazy(() => import('@/pages/admin/AdminReconciliation'));
const AdminBRE = lazy(() => import('@/pages/admin/AdminBRE'));
const AdminFraud = lazy(() => import('@/pages/admin/AdminFraud'));
const AdminRoleManagement = lazy(() => import('@/pages/admin/AdminRoleManagement'));
const StaffUserListPage = lazy(() => import('@/pages/admin/StaffUserListPage'));
const StaffUserFormPage = lazy(() => import('@/pages/admin/StaffUserFormPage'));
const RoleFormPage = lazy(() => import('@/pages/admin/RoleFormPage'));
const AdminSecurity = lazy(() => import('@/pages/admin/AdminSecurity'));
const AdminLoginAudit = lazy(() => import('@/pages/admin/AdminLoginAudit'));
const AdminCollections = lazy(() => import('@/pages/admin/AdminCollections'));
const AdminAssistedApplication = lazy(() => import('@/pages/admin/AdminAssistedApplication'));
const AdminUserActivity = lazy(() => import('@/pages/admin/AdminUserActivity'));
const AdminVideoDeclarations = lazy(() => import('@/pages/admin/AdminVideoDeclarations'));
const CaseManagement = lazy(() => import('@/pages/admin/CaseManagement'));
const AdminAuditLogs = lazy(() => import('@/pages/admin/AdminAuditLogs'));
const SystemDLQ = lazy(() => import('@/pages/admin/SystemDLQ'));
const AdminOperationsAnalytics = lazy(() => import('@/pages/admin/AdminOperationsAnalytics'));
const AdminGuide = lazy(() => import('@/pages/admin/AdminGuide'));
const ApplicationDetailsPage = lazy(() => import('@/pages/admin/ApplicationDetailsPage'));
const AdminBlacklist = lazy(() => import('@/pages/admin/AdminBlacklist'));
const AdminCreditPolicy = lazy(() => import('@/pages/admin/AdminCreditPolicy'));
const AdminCreditBuckets = lazy(() => import('@/pages/admin/AdminCreditBuckets'));
const AdminReferralLinks = lazy(() => import('@/pages/admin/AdminReferralLinks'));
const AdminCibilReporting = lazy(() => import('@/pages/admin/AdminCibilReporting'));
const CustomerHistoryPage = lazy(() => import('@/pages/admin/CustomerHistoryPage'));
const Account360Page = lazy(() => import('@/pages/admin/Account360Page'));
const CreditManagerReportPage = lazy(() => import('@/pages/admin/CreditManagerReportPage'));
const TelecallerReportPage = lazy(() => import('@/pages/admin/TelecallerReportPage'));
const UnderwriterReportPage = lazy(() => import('@/pages/admin/UnderwriterReportPage'));
const OperationsReportPage = lazy(() => import('@/pages/admin/OperationsReportPage'));
const ManagementFunnelPage = lazy(() => import('@/pages/admin/ManagementFunnelPage'));
const LoanBookMisPage = lazy(() => import('@/pages/admin/LoanBookMisPage'));
const AdminPaymentGateway = lazy(() => import('@/pages/admin/AdminPaymentGateway'));
const NotFound = lazy(() => import('@/pages/NotFound'));

// Layouts
const AdminLayout = lazy(() => import('@/components/layouts/AdminLayout'));

// Route Guards
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AdminRoute } from '@/components/AdminRoute';
import { PermissionRouteGuard, LoanBookMisGuard, MainDashboardGuard } from '@/components/admin/PermissionRouteGuard';

// Loading Component
const PageLoader = () => (
  <div className="fixed top-0 left-0 right-0 z-[9999]">
    <div className="h-1 w-full bg-zinc-100 overflow-hidden">
      <div className="h-full bg-zinc-950 animate-progress origin-left"></div>
    </div>
    <style>{`
      @keyframes progress {
        0% { transform: scaleX(0); }
        50% { transform: scaleX(0.7); }
        100% { transform: scaleX(1); }
      }
      .animate-progress {
        animation: progress 2s ease-in-out infinite;
      }
    `}</style>
  </div>
);

const RootRedirect = () => {
  const { loading, isAuthenticated } = useAuth();

  if (loading) {
    return <PageLoader />;
  }

  return <Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />;
};

// ==========================================
// APP ROUTER COMPONENT
// ==========================================
const LazyRoute = ({ children }) => (
  <Suspense fallback={<PageLoader />}>
    {children}
  </Suspense>
);

export const AppRouter = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* ==========================================
            PUBLIC USER ROUTES
        ========================================== */}
        <Route path="/login" element={<LazyRoute><Login /></LazyRoute>} />
        <Route path="/register" element={<RegisterRedirect />} />
        <Route path="/privacy-policy" element={<LazyRoute><PrivacyPolicy /></LazyRoute>} />
        <Route path="/terms-and-conditions" element={<LazyRoute><TermsAndConditions /></LazyRoute>} />
        <Route path="/loan-agreement" element={<LazyRoute><LoanAgreement /></LazyRoute>} />
        <Route path="/verify-selfie" element={<LazyRoute><VerifySelfie /></LazyRoute>} />
        <Route path="/upload-docs" element={<LazyRoute><CustomerDocumentUploadPage /></LazyRoute>} />
        <Route path="/upload-docs/:token" element={<LazyRoute><CustomerDocumentUploadPage /></LazyRoute>} />
        <Route path="/video-declaration/:token" element={<LazyRoute><PublicVideoDeclarationPage /></LazyRoute>} />
        <Route path="/s/:code" element={<LazyRoute><CmShareRedirect /></LazyRoute>} />
        <Route path="/r/:slug" element={<LazyRoute><ReferralRedirect /></LazyRoute>} />

        {/* ==========================================
            PUBLIC ADMIN ROUTES
        ========================================== */}
        <Route path="/admin/login" element={<LazyRoute><AdminLogin /></LazyRoute>} />
        <Route path="/admin/register" element={<Navigate to="/admin/login" replace />} />

        {/* ==========================================
            PROTECTED USER ROUTES
        ========================================== */}
        <Route path="/dashboard" element={<ProtectedRoute><LazyRoute><Dashboard /></LazyRoute></ProtectedRoute>} />
      
        <Route path="/loan/applications" element={
          <ProtectedRoute>
            <LazyRoute><LoanApplications /></LazyRoute>
          </ProtectedRoute>
        } />
        
        <Route path="/repayment" element={
          <ProtectedRoute>
            <LazyRoute><LoanRepayment /></LazyRoute>
          </ProtectedRoute>
        } />

        <Route path="/profile" element={<ProtectedRoute><LazyRoute><LoanEligibility /></LazyRoute></ProtectedRoute>} />

        <Route path="/documents" element={<ProtectedRoute><LazyRoute><Documents /></LazyRoute></ProtectedRoute>} />
        <Route path="/account" element={<ProtectedRoute><LazyRoute><Account /></LazyRoute></ProtectedRoute>} />
        <Route path="/account/2fa" element={<ProtectedRoute><LazyRoute><Setup2FA /></LazyRoute></ProtectedRoute>} />
        <Route path="/referrals" element={<ProtectedRoute><LazyRoute><Referrals /></LazyRoute></ProtectedRoute>} />
        <Route path="/support" element={<ProtectedRoute><LazyRoute><Support /></LazyRoute></ProtectedRoute>} />

        {/* ==========================================
            PROTECTED ADMIN ROUTES
        ========================================== */}
        <Route path="/admin" element={<AdminRoute><LazyRoute><AdminLayout /></LazyRoute></AdminRoute>}>
          <Route
            index
            element={
              <MainDashboardGuard>
                <AdminDashboard />
              </MainDashboardGuard>
            }
          />
          <Route
            path="dashboard"
            element={
              <MainDashboardGuard>
                <AdminDashboard />
              </MainDashboardGuard>
            }
          />
          <Route path="users" element={<Navigate to="/admin/applications" replace />} />
          <Route path="applications/fill/:token" element={<AdminAssistedApplication />} />
          <Route path="applications" element={<AdminApplications />}>
              <Route path=":applicationId" element={<ApplicationDetailsPage />} />
          </Route>
          <Route
            path="repayments"
            element={
              <PermissionRouteGuard permissionCode="payment.repayments">
                <AdminRepayments />
              </PermissionRouteGuard>
            }
          />
          <Route
            path="disbursal-sheet"
            element={
              <PermissionRouteGuard permissionCode="payment.disbursal_sheet">
                <LazyRoute><AdminDisbursalSheet /></LazyRoute>
              </PermissionRouteGuard>
            }
          />
          <Route path="reconciliation" element={<AdminReconciliation />} />
          <Route
            path="payment-gateway"
            element={
              <PermissionRouteGuard permissionCode="payment.enach" fallbackPermissionCode="payment.repayments">
                <LazyRoute><AdminPaymentGateway /></LazyRoute>
              </PermissionRouteGuard>
            }
          />
          <Route path="mandates" element={<Navigate to="/admin/payment-gateway" replace />} />
          <Route path="autocollect" element={<Navigate to="/admin/payment-gateway" replace />} />
          <Route
            path="bre"
            element={
              <LazyRoute>
                <BrePolicyVaultGate title="BRE Management">
                  <AdminBRE />
                </BrePolicyVaultGate>
              </LazyRoute>
            }
          />
          <Route
            path="fraud"
            element={
              <LazyRoute>
                <AdminFraud />
              </LazyRoute>
            }
          />
          <Route path="roles" element={
            <PermissionRouteGuard permissionCode="admin.roles">
              <AdminRoleManagement />
            </PermissionRouteGuard>
          } />
          <Route path="roles/new" element={
            <PermissionRouteGuard permissionCode="admin.roles" action="can_create">
              <LazyRoute><RoleFormPage /></LazyRoute>
            </PermissionRouteGuard>
          } />
          <Route path="roles/:id/edit" element={
            <PermissionRouteGuard permissionCode="admin.roles" action="can_edit">
              <LazyRoute><RoleFormPage /></LazyRoute>
            </PermissionRouteGuard>
          } />
          <Route path="staff-users" element={
            <PermissionRouteGuard permissionCode="admin.users">
              <LazyRoute><StaffUserListPage /></LazyRoute>
            </PermissionRouteGuard>
          } />
          <Route path="staff-users/new" element={
            <PermissionRouteGuard permissionCode="admin.users" action="can_create">
              <LazyRoute><StaffUserFormPage /></LazyRoute>
            </PermissionRouteGuard>
          } />
          <Route path="staff-users/:id/edit" element={
            <PermissionRouteGuard permissionCode="admin.users" action="can_edit">
              <LazyRoute><StaffUserFormPage /></LazyRoute>
            </PermissionRouteGuard>
          } />
          <Route path="security" element={<AdminSecurity />} />
          <Route path="login-audit" element={
            <PermissionRouteGuard permissionCode="admin.security_audit">
              <AdminLoginAudit />
            </PermissionRouteGuard>
          } />
          <Route path="collection" element={<AdminCollections />} />
          <Route path="cases" element={<CaseManagement />} />
          <Route path="ledger" element={<RetiredAdminPageRedirect />} />
          <Route
            path="video-declarations"
            element={
              <PermissionRouteGuard permissionCode="payment.video">
                <AdminVideoDeclarations />
              </PermissionRouteGuard>
            }
          />
          <Route path="analytics" element={<AdminOperationsAnalytics />} />
          {/* <Route path="dlq" element={<SystemDLQ />} /> */}
          <Route
            path="blacklist"
            element={
              <PermissionRouteGuard permissionCode="leads.blacklist">
                <AdminBlacklist />
              </PermissionRouteGuard>
            }
          />
          <Route
            path="settings"
            element={
              <BrePolicyVaultGate title="Credit & re-loan policy">
                <LazyRoute><AdminCreditPolicy /></LazyRoute>
              </BrePolicyVaultGate>
            }
          />
          <Route
            path="credit-policy"
            element={
              <BrePolicyVaultGate title="Credit & re-loan policy">
                <LazyRoute><AdminCreditPolicy /></LazyRoute>
              </BrePolicyVaultGate>
            }
          />
          <Route path="credit-buckets" element={<LazyRoute><AdminCreditBuckets /></LazyRoute>} />
          <Route path="referral-links" element={<LazyRoute><AdminReferralLinks /></LazyRoute>} />
          <Route path="cibil" element={<AdminCibilReporting />} />
          <Route path="customers/:customerCode" element={<LazyRoute><CustomerHistoryPage /></LazyRoute>} />
          <Route path="accounts/:accountRef" element={<LazyRoute><Account360Page /></LazyRoute>} />
          <Route path="reports/credit-managers" element={<LazyRoute><CreditManagerReportPage /></LazyRoute>} />
          <Route path="reports/telecallers" element={<LazyRoute><TelecallerReportPage /></LazyRoute>} />
          <Route path="reports/underwriters" element={<LazyRoute><UnderwriterReportPage /></LazyRoute>} />
          <Route path="reports/operations" element={<LazyRoute><OperationsReportPage /></LazyRoute>} />
          <Route path="reports/management-funnel" element={<LazyRoute><ManagementFunnelPage /></LazyRoute>} />
          <Route path="reports/loan-book" element={<LoanBookMisGuard><LazyRoute><LoanBookMisPage /></LazyRoute></LoanBookMisGuard>} />
          {/* <Route path="guide" element={<AdminGuide />} /> */}
        </Route>

        {/* ==========================================
            DEFAULT & 404 REDIRECTS
        ========================================== */}
        <Route path="/" element={<RootRedirect />} />
        <Route path="*" element={<LazyRoute><NotFound /></LazyRoute>} />
      </Routes>
    </BrowserRouter>
  );
};

export default AppRouter;
