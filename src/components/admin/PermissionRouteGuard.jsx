import { useEffect, useRef } from 'react';
import { Navigate } from 'react-router-dom';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { useNotifications } from '@/contexts/NotificationContext';
import { hasPermission } from '@/lib/permissionUtils';
import {
  adminHomePath,
  canOpenLoanBookMis,
  canOpenMainDashboard,
  normalizeAdminRole,
} from '@/config/adminNavigation';

/**
 * Blocks custom-permission staff from routes they were not granted in the module matrix.
 * Super Admin bypasses; role-only staff rely on API enforcement.
 */
export function PermissionRouteGuard({
  permissionCode,
  fallbackPermissionCode,
  action = 'can_view',
  children,
}) {
  const { admin } = useAdminAuth();
  const { toast } = useNotifications();
  const notifiedRef = useRef(false);

  const roleKey = normalizeAdminRole(admin?.role_code || admin?.role);
  const isSuperAdmin = roleKey === 'super_admin';
  const isOrgAdmin = roleKey === 'org_admin';
  // Org Admin may write roles (Super Admin role locked in UI/API); staff users stay Super Admin only.
  const roleWriteDenied = isOrgAdmin && action !== 'can_view' && permissionCode === 'admin.users';

  const hasAnyPermission =
    hasPermission(admin?.permissionMap, permissionCode, action) ||
    (fallbackPermissionCode
      ? hasPermission(admin?.permissionMap, fallbackPermissionCode, action)
      : false);

  const allowed = isSuperAdmin
    || (isOrgAdmin && !roleWriteDenied)
    || (!isOrgAdmin && !admin?.has_custom_permissions)
    || (!isOrgAdmin && hasAnyPermission);

  useEffect(() => {
    if (!allowed && (admin?.has_custom_permissions || isOrgAdmin) && !notifiedRef.current) {
      notifiedRef.current = true;
      toast('Access denied', 'You do not have permission to open this page.');
    }
  }, [allowed, admin?.has_custom_permissions, isOrgAdmin, permissionCode, toast]);

  if (!allowed) {
    return <Navigate to={adminHomePath(roleKey)} replace />;
  }

  return children;
}

export function LoanBookMisGuard({ children }) {
  const { admin } = useAdminAuth();
  const { toast } = useNotifications();
  const notifiedRef = useRef(false);
  const roleKey = normalizeAdminRole(admin?.role_code || admin?.role);
  const allowed = canOpenLoanBookMis(roleKey, admin?.permissionMap);

  useEffect(() => {
    if (!allowed && admin && !notifiedRef.current) {
      notifiedRef.current = true;
      toast('Access denied', 'You do not have permission to open Loan Book MIS.');
    }
  }, [allowed, admin, toast]);

  if (!allowed) {
    return <Navigate to={adminHomePath(roleKey)} replace />;
  }

  return children;
}

/** Main dashboard (portfolio KPIs) — super_admin and admin only. */
export function MainDashboardGuard({ children }) {
  const { admin } = useAdminAuth();
  const roleKey = normalizeAdminRole(admin?.role_code || admin?.role);
  if (!canOpenMainDashboard(roleKey)) {
    return <Navigate to={adminHomePath(roleKey)} replace />;
  }
  return children;
}
