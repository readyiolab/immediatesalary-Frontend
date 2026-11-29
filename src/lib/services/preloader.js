/**
 * Preloader utility to trigger dynamic imports ahead of time
 */
const routeImports = {
    '/dashboard': () => import('@/pages/user/Dashboard'),
    '/loan/applications': () => import('@/pages/user/LoanApplications'),
    '/repayment': () => import('@/pages/user/LoanRepayment'),
    '/account': () => import('@/pages/user/Account'),
    '/account/2fa': () => import('@/pages/auth/Setup2FA'),
    '/referrals': () => import('@/pages/user/Referrals'),
    '/support': () => import('@/pages/user/Support'),
    // Admin routes
    '/admin': () => import('@/pages/admin/AdminDashboard'),
    '/admin/dashboard': () => import('@/pages/admin/AdminDashboard'),
    '/admin/applications': () => import('@/pages/admin/AdminApplications'),
    '/admin/applications/detail': () => import('@/pages/admin/ApplicationDetailsPage'),
    '/admin/repayments': () => import('@/pages/admin/AdminRepayments'),
    '/admin/reconciliation': () => import('@/pages/admin/AdminReconciliation'),
    '/admin/bre': () => import('@/pages/admin/AdminBRE'),
    '/admin/fraud': () => import('@/pages/admin/AdminFraud'),
    '/admin/roles': () => import('@/pages/admin/AdminRoleManagement'),
    '/admin/security': () => import('@/pages/admin/AdminSecurity'),
    '/admin/login-audit': () => import('@/pages/admin/AdminLoginAudit'),
    '/admin/collection': () => import('@/pages/admin/AdminCollections'),
    '/admin/cases': () => import('@/pages/admin/CaseManagement'),
    '/admin/video-declarations': () => import('@/pages/admin/AdminVideoDeclarations'),
    '/admin/analytics': () => import('@/pages/admin/AdminOperationsAnalytics'),
    '/admin/blacklist': () => import('@/pages/admin/AdminBlacklist'),
    '/admin/credit-policy': () => import('@/pages/admin/AdminCreditPolicy'),
    '/admin/credit-buckets': () => import('@/pages/admin/AdminCreditBuckets'),
    '/admin/settings': () => import('@/pages/admin/AdminCreditPolicy'),
    '/admin/cibil': () => import('@/pages/admin/AdminCibilReporting'),
    // DSA routes
};

export const preloadRoute = (path) => {
    if (!path) return;
    const cleanPath = path.split('?')[0];
    const importer = routeImports[cleanPath];
    if (importer) {
        importer().catch(() => { }); // Preload and ignore errors
    }
};
