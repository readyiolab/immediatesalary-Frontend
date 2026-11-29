const normalizeRole = (role) =>
  String(role || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');

export const SETTLEMENT_CHECKER_ROLES = ['super_admin', 'org_admin', 'operations_manager'];
export const SETTLEMENT_MAKER_ROLES = [
  'super_admin',
  'org_admin',
  'operations_manager',
  'collection_manager',
  'operations',
];

export function isSettlementChecker(admin) {
  const role = normalizeRole(admin?.role_code || admin?.role);
  return SETTLEMENT_CHECKER_ROLES.includes(role);
}

export function isSettlementMaker(admin) {
  const role = normalizeRole(admin?.role_code || admin?.role);
  return SETTLEMENT_MAKER_ROLES.includes(role);
}

/** Collection punch makers — settlement makers plus collection executives. */
export const COLLECTION_PUNCH_MAKER_ROLES = [...SETTLEMENT_MAKER_ROLES, 'collection_executive'];

export function isCollectionPunchMaker(admin) {
  const role = normalizeRole(admin?.role_code || admin?.role);
  return COLLECTION_PUNCH_MAKER_ROLES.includes(role);
}

export function canApproveSettlement(admin, settlement) {
  if (!isSettlementChecker(admin)) return false;
  if (!settlement || settlement.status !== 'pending_approval') return false;
  const role = normalizeRole(admin?.role_code || admin?.role);
  // Super Admin may self-approve (same as penalty waiver); other checkers stay maker-checker
  if (role === 'super_admin') return true;
  if (Number(settlement.requested_by_admin) === Number(admin?.id)) return false;
  return true;
}

/** Penalty waiver approve: same as settlement, but Super Admin may self-approve. */
export function canApprovePenaltyWaiver(admin, waiver) {
  if (!isSettlementChecker(admin)) return false;
  if (!waiver || waiver.status !== 'pending_approval') return false;
  const role = normalizeRole(admin?.role_code || admin?.role);
  if (role === 'super_admin') return true;
  if (Number(waiver.requested_by_admin) === Number(admin?.id)) return false;
  return true;
}
