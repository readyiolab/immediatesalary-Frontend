import apiClient from './config';

export const adminAPI = {
  // ==========================================
  // ADMIN AUTHENTICATION
  // ==========================================
  adminRegister: (data) =>
    apiClient.post('/admin/auth/register', data),

  adminLogin: (data) =>
    apiClient.post('/admin/auth/login', data),

  adminStart2FA: (token) =>
    apiClient.post('/admin/auth/2fa/enroll', {}, { headers: { Authorization: `Bearer ${token}` } }),

  adminConfirm2FA: (token, code) =>
    apiClient.post('/admin/auth/2fa/confirm', { code }, { headers: { Authorization: `Bearer ${token}` } }),

  adminVerify2FA: (token, code, method = 'totp') =>
    apiClient.post('/admin/auth/2fa/verify', { code, method }, { headers: { Authorization: `Bearer ${token}` } }),

  adminSendStaffEmailOtp: (token) =>
    apiClient.post('/admin/auth/2fa/email-otp', {}, { headers: { Authorization: `Bearer ${token}` } }),

  getStaff2FAStatus: () => apiClient.get('/admin/auth/2fa/status'),
  disableStaff2FA: (data) => apiClient.post('/admin/auth/2fa/disable', data),
  getOwnAdminSessions: () => apiClient.get('/admin/auth/sessions'),
  revokeOwnAdminSession: (sessionId) => apiClient.post(`/admin/auth/sessions/${sessionId}/revoke`),
  getSecuritySummary: () => apiClient.get('/admin/security/summary'),
  getSecurityAudit: (params) => apiClient.get('/admin/security/audit', { params }),
  getSecurityEvent: (id) => apiClient.get(`/admin/security/audit/${id}`),
  getSecuritySessions: (params) => apiClient.get('/admin/security/sessions', { params }),
  revokeSecuritySession: (sessionId, reason) =>
    apiClient.post(`/admin/security/sessions/${sessionId}/revoke`, { reason }),
  suspendStaffAccount: (adminId, reason) =>
    apiClient.post(`/admin/security/admins/${adminId}/suspend`, { reason }),
  resetStaff2FA: (adminId, data) =>
    apiClient.post(`/admin/security/admins/${adminId}/reset-2fa`, data),
  getSecurityPolicies: () => apiClient.get('/admin/security/policies'),
  updateSecurityPolicy: (roleId, data) => apiClient.put(`/admin/security/policies/${roleId}`, data),

  adminLogout: () =>
    apiClient.post('/admin/auth/logout'),

  adminRefreshToken: () =>
    apiClient.post('/admin/auth/token/refresh', {}),

  // ==========================================
  // ADMIN DASHBOARD & MANAGEMENT
  // ==========================================
  // Get Dashboard Stats
  getDashboard: () => apiClient.get('/admin/dashboard'),

  // Get All Users
  getUsers: (params = {}, config = {}) => {
    return apiClient.get('/admin/users', { params, ...config });
  },

  // Get User Details
  getUserDetails: (userId) => apiClient.get(`/admin/users/${userId}`),
  getUserCompleteDetails: (userId) => apiClient.get(`/admin/users/progress/${userId}`),

  // Update User Status
  updateUserStatus: (userId, data) =>
    apiClient.patch(`/admin/users/${userId}/status`, data),

  // Get All Loan Applications
  getApplications: (params = {}, config = {}) => {
    return apiClient.get('/admin/applications', { params, ...config });
  },

  getApplicationDetails: (applicationId, params = {}) =>
    apiClient.get(`/admin/applications/${applicationId}`, { params }),

  getApplicationByToken: (token) =>
    apiClient.get(`/admin/applications/by-token/${token}`),

  getApplicationProgress: (applicationId) =>
    apiClient.get(`/admin/applications/${applicationId}/progress`),

  // Update Loan Status
  updateLoanStatus: (applicationId, data) =>
    apiClient.patch(`/admin/applications/${applicationId}/status`, data),

  // Update UPI ID
  updateUPIId: (applicationId, data) =>
    apiClient.patch(`/admin/applications/${applicationId}/upi`, data),

  // Staff bank edit that also works after e-sign / disbursal (not gated by the Digitap KYC lock)
  updateLoanBankDetails: (applicationId, data) =>
    apiClient.patch(`/admin/applications/${applicationId}/bank-details`, data),

  runCreditDecision: async (applicationRef, overrides = null) => {
    const response = await apiClient.post(
      `/credit-decision/${encodeURIComponent(applicationRef)}`,
      overrides || {}
    );
    return response;
  },

  getCreditApplicantFields: async (applicationRef) => {
    const response = await apiClient.get(
      `/credit-decision/${encodeURIComponent(applicationRef)}/applicant-fields`
    );
    return response;
  },

  resumeCreditDecision: async (applicationRef) => {
    const response = await apiClient.post(`/credit-decision/${encodeURIComponent(applicationRef)}/resume`);
    return response;
  },

  getCreditDecisionAaStatus: async (applicationRef, { force = false } = {}) => {
    const response = await apiClient.get(`/credit-decision/${encodeURIComponent(applicationRef)}/aa/status`, {
      params: force ? { force: 1, _t: Date.now() } : undefined,
    });
    return response;
  },

  initiateAaConsent: async (applicationRef, options = {}) => {
    const response = await apiClient.post(
      `/credit-decision/${encodeURIComponent(applicationRef)}/aa/initiate`,
      options
    );
    return response;
  },

  resendAaConsentEmail: async (applicationRef) => {
    const response = await apiClient.post(
      `/credit-decision/${encodeURIComponent(applicationRef)}/aa/resend-email`
    );
    return response;
  },

  getLatestCreditDecision: async (applicationRef, params = {}) => {
    const response = await apiClient.get(`/credit-decision/${encodeURIComponent(applicationRef)}/latest`, {
      params: { view: 'summary', ...params },
    });
    return response;
  },

  getCreditBureauSummary: async (applicationRef) => {
    const response = await apiClient.get(
      `/credit-decision/${encodeURIComponent(applicationRef)}/bureau/summary`
    );
    return response;
  },

  getCreditBureauDetail: async (applicationRef) => {
    const response = await apiClient.get(
      `/credit-decision/${encodeURIComponent(applicationRef)}/bureau/detail`
    );
    return response;
  },

  /** Slim identity/demog variations only — does not load full CRIF JSON */
  getCreditBureauIdentity: async (applicationRef) => {
    const response = await apiClient.get(
      `/credit-decision/${encodeURIComponent(applicationRef)}/bureau/identity`
    );
    return response;
  },

  getCreditBureauPdfUrl: async (applicationRef, reportId) => {
    const response = await apiClient.get(
      `/credit-decision/${encodeURIComponent(applicationRef)}/bureau/pdf/${encodeURIComponent(reportId)}`
    );
    return response;
  },

  getVioCibilReport: async (applicationRef) => {
    const response = await apiClient.get(
      `/credit-decision/${encodeURIComponent(applicationRef)}/cibil-report`
    );
    return response;
  },

  fetchVioCibilReport: async (applicationRef) => {
    const response = await apiClient.post(
      `/credit-decision/${encodeURIComponent(applicationRef)}/cibil-report`
    );
    return response;
  },

  /** Re-parse stored raw payload — no Vio / bureau charge */
  rebuildVioCibilReport: async (applicationRef) => {
    const response = await apiClient.post(
      `/credit-decision/${encodeURIComponent(applicationRef)}/cibil-report/rebuild`
    );
    return response;
  },

  getCreditBankDataReport: async (applicationRef, { force = false } = {}) => {
    const response = await apiClient.get(
      `/credit-decision/${encodeURIComponent(applicationRef)}/bank-data/report`,
      { params: force ? { _t: Date.now() } : undefined }
    );
    return response;
  },

  // CRIF Test Tool — standalone live pull for admin testing
  crifTestLookup: (mobile) =>
    apiClient.post('/admin/bre/crif-test/lookup', { mobile }),

  crifTestPull: (formData) =>
    apiClient.post('/admin/bre/crif-test/pull', formData),

  // Initiate Disbursement (queues to disbursal sheet — does not invent UTR)
  initiateDisbursement: (applicationId) =>
    apiClient.post(`/admin/applications/${applicationId}/disburse`),

  // Punch bank reference from application profile (requires registered e-mandate)
  punchDisbursalByApplication: (applicationId, data) =>
    apiClient.post(`/admin/applications/${applicationId}/punch-disbursal`, data),

  getDisbursalEligible: (params = {}) =>
    apiClient.get('/admin/disbursal-sheet/eligible', { params }),

  getDisbursalSheet: (params = {}) =>
    apiClient.get('/admin/disbursal-sheet', { params }),

  getDisbursalBatches: () =>
    apiClient.get('/admin/disbursal-sheet/batches'),

  moveToDisbursalSheet: (applicationIds) =>
    apiClient.post('/admin/disbursal-sheet/move', { applicationIds }),

  updateDisbursalPayoutCase: (applicationId, data) =>
    apiClient.post(`/admin/disbursal-sheet/applications/${applicationId}/action`, data),

  exportSelectedDisbursals: (disbursementIds) =>
    apiClient.post('/admin/disbursal-sheet/export-selected', { disbursementIds }, { responseType: 'blob' }),

  exportDisbursalMis: (params = {}) =>
    apiClient.get('/admin/disbursal-sheet/mis-export', { params, responseType: 'blob' }),

  punchDisbursal: (disbursementId, data) =>
    apiClient.post(`/admin/disbursal-sheet/${disbursementId}/punch`, data),

  validateBulkPunch: (items) =>
    apiClient.post('/admin/disbursal-sheet/bulk-punches/validate', { items }),

  createBulkPunch: (data) =>
    apiClient.post('/admin/disbursal-sheet/bulk-punches', data),

  getBulkPunch: (batchId) =>
    apiClient.get(`/admin/disbursal-sheet/bulk-punches/${batchId}`),

  getBulkPunchItems: (batchId, params = {}) =>
    apiClient.get(`/admin/disbursal-sheet/bulk-punches/${batchId}/items`, { params }),

  retryBulkPunch: (batchId, data) =>
    apiClient.post(`/admin/disbursal-sheet/bulk-punches/${batchId}/retry`, data),

  cancelBulkPunch: (batchId) =>
    apiClient.post(`/admin/disbursal-sheet/bulk-punches/${batchId}/cancel`),

  // Complete E-Sign
  completeEsign: (applicationId, documentUrls) =>
    apiClient.post(`/admin/applications/${applicationId}/complete-esign`, { documentUrls }),

  verifyBankDetails: (applicationId) =>
    apiClient.post(`/admin/applications/${applicationId}/verify-bank`),

  uploadSalarySlip: (applicationId, data) =>
    apiClient.post(`/admin/applications/${applicationId}/salary-slip`, data, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }),

  uploadEsignDocument: (applicationId, formData, docType) =>
    apiClient.post(`/admin/applications/${applicationId}/esign-document?docType=${docType}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }),

  uploadBankStatement: (applicationId, data) =>
    apiClient.post(`/admin/applications/${applicationId}/bank-statement`, data, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }),

  updateBankStatementPassword: (applicationId, statementId, data) =>
    apiClient.patch(`/admin/applications/${applicationId}/bank-statement/${statementId}/password`, data),

  uploadResidenceProof: (applicationId, data) =>
    apiClient.post(`/admin/applications/${applicationId}/residence-proof`, data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  uploadOtherDocument: (applicationId, data) =>
    apiClient.post(`/admin/applications/${applicationId}/other-document`, data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  uploadVideoDeclaration: (applicationId, data) =>
    apiClient.post(`/admin/applications/${applicationId}/video-declaration`, data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  deleteSalarySlip: (applicationId, slipId) =>
    apiClient.delete(`/admin/applications/${applicationId}/salary-slip/${slipId}`),

  deleteOtherDocument: (applicationId, documentId) =>
    apiClient.delete(`/admin/applications/${applicationId}/other-document/${documentId}`),

  renameOtherDocument: (applicationId, documentId, data) =>
    apiClient.patch(`/admin/applications/${applicationId}/other-document/${documentId}`, data),

  upsertDocumentRemark: (applicationId, data) =>
    apiClient.post(`/admin/applications/${applicationId}/document-remarks`, data),

  deleteDocumentRemark: (applicationId, remarkId) =>
    apiClient.delete(`/admin/applications/${applicationId}/document-remarks/${remarkId}`),

  addApplicationReference: (applicationId, data) =>
    apiClient.post(`/admin/applications/${applicationId}/references`, data),

  updateApplicationReference: (applicationId, referenceId, data) =>
    apiClient.put(`/admin/applications/${applicationId}/references/${referenceId}`, data),

  deleteApplicationReference: (applicationId, referenceId) =>
    apiClient.delete(`/admin/applications/${applicationId}/references/${referenceId}`),

  lookupReferenceMobileName: (applicationId, referenceId) =>
    apiClient.post(`/admin/applications/${applicationId}/references/${referenceId}/mobile-name-lookup`),

  updateApplicantProfile: (applicationId, data) =>
    apiClient.patch(`/admin/applications/${applicationId}/applicant-profile`, data),

  updatePrimaryMobile: (applicationId, data) =>
    apiClient.patch(`/admin/applications/${applicationId}/primary-mobile`, data),

  getProfile: () => apiClient.get('/admin/profile'),
  getMyShareLink: () => apiClient.get('/admin/me/share-link'),

  // Employee referral UTM links (separate from CM share)
  listEmployeeReferralLinks: (params = {}) =>
    apiClient.get('/admin/employee-referral-links', { params }),
  createEmployeeReferralLink: (data) => apiClient.post('/admin/employee-referral-links', data),
  updateEmployeeReferralLink: (id, data) =>
    apiClient.patch(`/admin/employee-referral-links/${id}`, data),
  listEmployeeReferralApplications: (id, params = {}) =>
    apiClient.get(`/admin/employee-referral-links/${id}/applications`, { params }),

  // Repayment tracking
  getLoanRepayments: (applicationId) =>
    apiClient.get(`/admin/applications/${applicationId}/repayments`),

  /** Loan account view: disbursement / interest / statement of account */
  getLoanAccountView: (applicationId) =>
    apiClient.get(`/admin/applications/${applicationId}/loan-account-view`),

  /** Lazy sections for application detail tabs */
  getApplicationDocumentsSection: (applicationId, options = {}) => {
    const bustCache = options?.bustCache === true;
    const suffix = bustCache ? `?_t=${Date.now()}` : '';
    return apiClient.get(`/admin/applications/${applicationId}/documents${suffix}`);
  },
  getApplicationKycSection: (applicationId, options = {}) => {
    const suffix = options?.bustCache === true ? `?_t=${Date.now()}` : '';
    return apiClient.get(`/admin/applications/${applicationId}/kyc${suffix}`);
  },
  getUnmaskedPan: (applicationId) =>
    apiClient.get(`/admin/applications/${applicationId}/unmasked-pan`),
  getApplicationBankSection: (applicationId, options = {}) => {
    const bustCache = options?.bustCache === true;
    const suffix = bustCache ? `?_t=${Date.now()}` : '';
    return apiClient.get(`/admin/applications/${applicationId}/bank${suffix}`);
  },
  getApplicationJourneySection: (applicationId) =>
    apiClient.get(`/admin/applications/${applicationId}/journey`),
  getApplicationLoanHistory: (applicationId) =>
    apiClient.get(`/admin/applications/${applicationId}/loan-history`),
  getApplicationCam: (applicationId) =>
    apiClient.get(`/admin/applications/${applicationId}/cam`),
  getApplicationCamVersion: (applicationId, versionId) =>
    apiClient.get(`/admin/applications/${applicationId}/cam/versions/${versionId}`),
  saveApplicationCam: (applicationId, data) =>
    apiClient.put(`/admin/applications/${applicationId}/cam`, data),
  submitApplicationToUnderwriter: (applicationId, data) =>
    apiClient.post(`/admin/applications/${applicationId}/submit-to-underwriter`, data),
  returnApplicationToCreditManager: (applicationId, data) =>
    apiClient.post(`/admin/applications/${applicationId}/return-to-credit-manager`, data),
  approveApplicationByUnderwriter: (applicationId, data) =>
    apiClient.post(`/admin/applications/${applicationId}/underwriter-approve`, data),
  getApplicationWorkflowHistory: (applicationId, params = {}) =>
    apiClient.get(`/admin/applications/${applicationId}/workflow-history`, { params }),

  // Get All Repayments (Global)
  getRepayments: (params = {}) => {
    const queryParams = new URLSearchParams(params).toString();
    return apiClient.get(`/admin/repayments${queryParams ? `?${queryParams}` : ''}`);
  },

  verifyRepayment: (repaymentId, data) =>
    apiClient.post(`/admin/repayments/${repaymentId}/verify`, data),

  // Bank Statement Reconciliation
  reconcileStatement: (formData) =>
    apiClient.post('/admin/repayments/reconcile', formData, {
      headers: { 'Content-Type': undefined },
    }),

  commitReconciliation: (data) =>
    apiClient.post('/admin/repayments/reconcile/commit', data),

  getReconciliationBatch: (batchId, params = {}) =>
    apiClient.get(`/admin/repayments/reconcile/batches/${batchId}`, { params }),

  listReconciliationBatches: (params = {}) =>
    apiClient.get('/admin/repayments/reconcile/batches', { params }),

  // Prepayment / Foreclosure calculation
  calculatePrepayment: (applicationId, prepaymentDate = null) =>
    apiClient.post(`/admin/applications/${applicationId}/prepayment-calculate`, { prepaymentDate }),

  // Blocked Locations Management
  getBlockedLocations: () => apiClient.get('/admin/blocked-locations'),
  addBlockedLocation: (data) => apiClient.post('/admin/blocked-locations', data),
  removeBlockedLocation: (id) => apiClient.delete(`/admin/blocked-locations/${id}`),

  // Blocked identifiers (IP / device / PAN / mobile / email / bank)
  getBlockedIdentifiers: (params = {}) => apiClient.get('/admin/blocked-identifiers', { params }),
  addBlockedIdentifier: (data) => apiClient.post('/admin/blocked-identifiers', data),
  removeBlockedIdentifier: (id) => apiClient.delete(`/admin/blocked-identifiers/${id}`),

  // Blacklisted Customers Management
  getBlacklistedCustomers: (params = {}) => {
    return apiClient.get('/admin/blacklisted-customers', { params });
  },
  addBlacklistedCustomer: (data) => apiClient.post('/admin/blacklisted-customers', data),
  removeBlacklistedCustomer: (id) => apiClient.delete(`/admin/blacklisted-customers/${id}`),
  blacklistFromApplication: (applicationId, data) => apiClient.post(`/admin/applications/${applicationId}/blacklist`, data),

  // Fraud / duplicate identity review
  listFraudAssessments: (params = {}) => apiClient.get('/admin/fraud/assessments', { params }),
  getApplicationFraud: (applicationId) => apiClient.get(`/admin/fraud/applications/${applicationId}`),
  rerunApplicationFraud: (applicationId, data = {}) =>
    apiClient.post(`/admin/fraud/applications/${applicationId}/rerun`, data),
  reviewFraudAssessment: (assessmentId, data) =>
    apiClient.post(`/admin/fraud/assessments/${assessmentId}/review`, data),
  clearFraudAssessment: (assessmentId, data = {}) =>
    apiClient.post(`/admin/fraud/assessments/${assessmentId}/clear`, data),

  // Get Activity Logs
  getActivityLogs: (params = {}, config = {}) => {
    return apiClient.get('/admin/activity-logs', { params, ...config });
  },

  // Get User Activity Tracking Logs (New)
  getUserActivity: (params = {}) => {
    return apiClient.get('/admin/user-activity', { params });
  },

  // Get Application Counts
  getApplicationCounts: (config = {}) => apiClient.get('/admin/applications/counts', config),

  // Get All Settings
  getSettings: () => apiClient.get('/admin/settings'),

  // Update Settings (Super Admin only)
  updateSettings: (data) => apiClient.patch('/admin/settings', data),

  // Easebuzz Payment Gateway, Mandates, Debits (eNACH) & Scheduler
  getPaymentGatewaySettings: () => apiClient.get('/admin/payment-gateway'),
  updatePaymentGatewaySettings: (data) => apiClient.patch('/admin/payment-gateway', data),
  getEasebuzzMandates: (params) => apiClient.get('/admin/payment-gateway/mandates', { params }),
  getOverdueMandateCollections: (params) => apiClient.get('/admin/payment-gateway/overdue-collections', { params }),
  syncEasebuzzMandate: (idOrTransactionId, data) => apiClient.post(`/admin/payment-gateway/mandates/${encodeURIComponent(idOrTransactionId)}/sync`, data),
  createUpiMandateS2S: (data) => apiClient.post('/admin/payment-gateway/upi-mandate/s2s', data),
  initiateEasebuzzDebit: (data) => apiClient.post('/admin/payment-gateway/debits/initiate', data),
  bulkInitiateEasebuzzDebits: (data) => apiClient.post('/admin/payment-gateway/debits/bulk-initiate', data),
  cancelEasebuzzDebit: (data) => apiClient.post('/admin/payment-gateway/debits/cancel', data),
  bulkCancelEasebuzzDebits: (data) => apiClient.post('/admin/payment-gateway/debits/bulk-cancel', data),
  runAutoDebitNow: () => apiClient.post('/admin/payment-gateway/auto-debit/run'),
  getEasebuzzDebits: (params) => apiClient.get('/admin/payment-gateway/debits', { params }),
  getEasebuzzDebitDetails: (idOrMrn) => apiClient.get(`/admin/payment-gateway/debits/${encodeURIComponent(idOrMrn)}`),
  createEasebuzzScheduler: (data) => apiClient.post('/admin/payment-gateway/scheduler', data),
  updateEasebuzzSchedulerStatus: (schedulerId, data) => apiClient.post(`/admin/payment-gateway/scheduler/${encodeURIComponent(schedulerId)}/status`, data),
  editEasebuzzScheduler: (schedulerId, data) => apiClient.post(`/admin/payment-gateway/scheduler/${encodeURIComponent(schedulerId)}/update`, data),
  getEasebuzzSchedulerReport: (schedulerId) => apiClient.get(`/admin/payment-gateway/scheduler/${encodeURIComponent(schedulerId)}/report`),
  getEnachCollectionSettings: () => apiClient.get('/admin/payment-gateway/collection-settings'),
  updateEnachCollectionSettings: (data) => apiClient.patch('/admin/payment-gateway/collection-settings', data),
  getEnachCollectionCalendar: (params) => apiClient.get('/admin/payment-gateway/collection-calendar', { params }),
  getEnachCollectionDues: (params) => apiClient.get('/admin/payment-gateway/collection-dues', { params }),
  getEnachCollectionSummary: (params) => apiClient.get('/admin/payment-gateway/collection-summary', { params }),
  validateEnachCollection: (data) => apiClient.post('/admin/payment-gateway/collection-validate', data),
  getEnachCollectionAlerts: (params) => apiClient.get('/admin/payment-gateway/collection-alerts', { params }),
  updateEnachCollectionAlert: (id, data) => apiClient.patch(`/admin/payment-gateway/collection-alerts/${id}`, data),

  // Credit / re-loan policy
  getCreditPolicySettings: () => apiClient.get('/admin/credit-policy/settings'),
  updateCreditPolicySettings: (data) => apiClient.patch('/admin/credit-policy/settings', data),
  getCreditBuckets: () => apiClient.get('/admin/credit-buckets'),
  updateCreditBuckets: (data) => apiClient.put('/admin/credit-buckets', data),
  rebalanceCreditBuckets: () => apiClient.post('/admin/credit-buckets/rebalance'),
  getCreditAllocationHistory: (params) => apiClient.get('/admin/credit-buckets/allocation-history', { params }),
  getUserCreditPolicy: (userId) => apiClient.get(`/admin/users/${userId}/credit-policy`),
  clearUserCreditCoolOff: (userId, data) =>
    apiClient.post(`/admin/users/${userId}/credit-policy/clear-cooloff`, data),
  restoreUserCreditEligibility: (userId, data) =>
    apiClient.post(`/admin/users/${userId}/credit-policy/restore`, data),
  getUserReloanStatus: (userId) => apiClient.get(`/admin/users/${userId}/reloan`),
  startUserReloan: (userId) => apiClient.post(`/admin/users/${userId}/reloan`),

  // Super Admin Overrides
  updateSalaryDate: (userId, data) =>
    apiClient.patch(`/admin/users/${userId}/salary-date`, data),

  updateRepaymentDueDate: (repaymentId, data) =>
    apiClient.patch(`/admin/repayments/${repaymentId}/due-date`, data),

  overrideRepaymentStatus: (repaymentId, data) =>
    apiClient.patch(`/admin/repayments/${repaymentId}/status-override`, data),

  // Document management
  getLoanDocument: (applicationId, docType, params = {}) =>
    apiClient.get(`/admin/applications/${applicationId}/documents/${docType}`, {
      responseType: 'blob',
      params,
    }),

  getGenericDocument: (docType, applicationNumber, url, fileFormat = null) => {
    const formatParam = fileFormat ? `&format=${encodeURIComponent(fileFormat)}` : '';
    return apiClient.get(`/documents/download/${docType}/${applicationNumber}?url=${encodeURIComponent(url)}${formatParam}`, {
      responseType: 'blob'
    });
  },

  // ==========================================
  // STRICT LOAN JOURNEY APIs
  // ==========================================

  // Verify/Reject video declaration (admin)
  createVideoDeclarationLink: (applicationId, data = {}) =>
    apiClient.post(`/admin/applications/${applicationId}/video-declaration/link`, data),

  verifyVideoDeclaration: (applicationId, data) =>
    apiClient.post(`/admin/applications/${applicationId}/verify-video`, data),

  // Get all video declarations (admin)
  getVideoDeclarations: (params = {}, config = {}) =>
    apiClient.get('/admin/video-declarations', { params, ...config }),

  // ==========================================
  // TELECALLER & ASSISTED MODE
  // ==========================================
  assignApplication: (applicationId, adminId) =>
    apiClient.post(`/admin/applications/${applicationId}/assign`, { adminId }),

  assignBatchApplications: (data) =>
    apiClient.post('/admin/applications/assign-batch', data),

  autoAssignApplications: (data) =>
    apiClient.post('/admin/applications/auto-assign', data),

  reassignTelecallerApplications: (applicationIds, adminId) =>
    apiClient.post('/admin/applications/reassign-telecaller', { applicationIds, adminId }),

  markTelecallerAbsent: (telecallerId) =>
    apiClient.post(`/admin/telecallers/${telecallerId}/mark-absent`),

  markTelecallerAvailable: (telecallerId) =>
    apiClient.post(`/admin/telecallers/${telecallerId}/mark-available`),

  assignCreditManager: (applicationId, adminId) =>
    apiClient.post(`/admin/applications/${applicationId}/assign-credit`, { adminId }),

  autoAssignCreditManagers: () =>
    apiClient.post('/admin/applications/auto-assign-credit'),

  logCall: (data) =>
    apiClient.post('/admin/calls/log', data),

  verifyCustomerReference: (applicationId, data) =>
    apiClient.post(`/admin/applications/${applicationId}/verify-reference`, data),

  ensureAssistedToken: (applicationId) =>
    apiClient.post(`/admin/applications/${applicationId}/ensure-assisted-token`),

  lockApplication: (id) =>
    apiClient.post(`/admin/applications/${id}/lock`),

  unlockApplication: (id) =>
    apiClient.post(`/admin/applications/${id}/unlock`),

  getTelecallerStats: () =>
    apiClient.get('/admin/telecaller/stats'),

  getCallLogs: (applicationId, { force = false } = {}) =>
    apiClient.get(
      `/admin/applications/${applicationId}/call-logs`,
      force ? { params: { _t: Date.now() } } : undefined
    ),

  getAdmins: (role = null) =>
    apiClient.get(`/admin/admins${role ? `?role=${role}` : ''}`),

  submitAssistedApplication: (data) =>
    apiClient.post('/admin/applications/assisted-submit', data),

  // ==========================================
  // APPLICATION HISTORY / LOOKUPS
  // ==========================================
  getLoanAuditLogs: (applicationId, params = {}) =>
    apiClient.get(`/admin/applications/${applicationId}/history`, { params }),

  lookupCustomer: (q) =>
    apiClient.get('/admin/customers/lookup', { params: { q } }),

  lookupExistingCustomer: (params = {}) =>
    apiClient.get('/admin/customers/existing', { params }),

  getLookupStates: () =>
    apiClient.get('/admin/lookups/states'),

  getLookupCreditManagers: () =>
    apiClient.get('/admin/lookups/credit-managers'),

  getCreditManagerReport: (params = {}) =>
    apiClient.get('/admin/reports/credit-managers', { params }),

  getUnassignedCreditLeads: (params = {}, config = {}) =>
    apiClient.get('/admin/reports/credit-managers/unassigned', { params, signal: config.signal }),

  assignCreditManagersBatch: (applicationIds, adminId) =>
    apiClient.post('/admin/applications/assign-credit-batch', { applicationIds, adminId }),

  getTelecallerReport: (params = {}) =>
    apiClient.get('/admin/reports/telecallers', { params }),

  getUnassignedTelecallerLeads: (params = {}, config = {}) =>
    apiClient.get('/admin/reports/telecallers/unassigned', { params, signal: config.signal }),

  getAssignedTelecallerLeads: (params = {}, config = {}) =>
    apiClient.get('/admin/reports/telecallers/assigned', { params, signal: config.signal }),

  getUnderwriterReport: (params = {}) =>
    apiClient.get('/admin/reports/underwriters', { params }),

  getUnassignedUnderwriterLeads: (params = {}, config = {}) =>
    apiClient.get('/admin/reports/underwriters/unassigned', { params, signal: config.signal }),

  assignUnderwriter: (applicationId, adminId) =>
    apiClient.post(`/admin/applications/${applicationId}/assign-underwriter`, { adminId }),

  autoAssignUnderwriters: () =>
    apiClient.post('/admin/applications/auto-assign-underwriter'),

  getOperationsReport: (params = {}) =>
    apiClient.get('/admin/reports/operations', { params }),

  getUnassignedOpsLeads: (params = {}, config = {}) =>
    apiClient.get('/admin/reports/operations/unassigned', { params, signal: config.signal }),

  assignOpsManager: (applicationId, adminId) =>
    apiClient.post(`/admin/applications/${applicationId}/assign-ops`, { adminId }),

  autoAssignOpsManagers: () =>
    apiClient.post('/admin/applications/auto-assign-ops'),

  getManagementFunnel: (params = {}) =>
    apiClient.get('/admin/reports/management-funnel', { params }),

  createReportExport: (data) =>
    apiClient.post('/admin/reports/exports', data),

  getReportExport: (reportId) =>
    apiClient.get(`/admin/reports/exports/${reportId}`),

  downloadReportExport: (reportId) =>
    apiClient.get(`/admin/reports/exports/${reportId}/download`, { responseType: 'blob' }),

  getJourneyPipeline: (applicationId) =>
    apiClient.get(`/admin/applications/${applicationId}/journey-pipeline`),

  // MIS Export
  exportMIS: (category = 'all') =>
    apiClient.get(`/admin/mis-export?category=${category}`, {
      responseType: 'blob',
    }),

  // Loan Book MIS
  getLoanBook: (params = {}) =>
    apiClient.get('/admin/mis/loan-book', { params }),

  getLoanBookSummary: (params = {}) =>
    apiClient.get('/admin/mis/loan-book/summary', { params }),

  getLoanBookDpdSummary: (params = {}) =>
    apiClient.get('/admin/mis/loan-book/dpd-summary', { params }),

  exportLoanBook: (params = {}) =>
    apiClient.get('/admin/mis/loan-book/export', { params, responseType: 'blob' }),

  getPaymentsLedger: (params = {}) =>
    apiClient.get('/admin/mis/payments-ledger', { params }),

  getPaymentsLedgerSummary: (params = {}) =>
    apiClient.get('/admin/mis/payments-ledger/summary', { params }),

  exportPaymentsLedger: (params = {}) =>
    apiClient.get('/admin/mis/payments-ledger/export', { params, responseType: 'blob' }),

  getCollectionEfficiency: (params = {}) =>
    apiClient.get('/admin/mis/collection-efficiency', { params }),

  exportCollectionEfficiency: (params = {}) =>
    apiClient.get('/admin/mis/collection-efficiency/export', { params, responseType: 'blob' }),

  getCollectionDashboard: (params = {}) =>
    apiClient.get('/admin/mis/collection-efficiency/dashboard', { params }),

  exportCollectionDashboard: (params = {}) =>
    apiClient.get('/admin/mis/collection-efficiency/dashboard/export', { params, responseType: 'blob' }),

  getMisReconciliation: (params = {}) =>
    apiClient.get('/admin/mis/reconciliation', { params }),

  exportMisWorkbook: (params = {}) =>
    apiClient.get('/admin/mis/export', { params, responseType: 'blob' }),

  // ==========================================
  // LEDGER BOOK (Phase 5)
  // ==========================================
  getLedgerEntries: (params = {}) => {
    return apiClient.get('/admin/ledger', { params });
  },

  getLedgerSummary: (params = {}) => {
    return apiClient.get('/admin/ledger/summary', { params });
  },

  getLedgerAccounts: (params = {}) => {
    return apiClient.get('/admin/ledger/accounts', { params });
  },

  postLedgerAdjustment: (data) => apiClient.post('/admin/ledger/adjustment', data),

  exportLedgerCSV: (params = {}) => {
    const queryParams = new URLSearchParams(params).toString();
    return apiClient.get(`/admin/ledger/export${queryParams ? `?${queryParams}` : ''}`, {
      responseType: 'blob'
    });
  },

  // ==========================================
  // CASE MANAGEMENT AND TICKETS
  // ==========================================
  getCases: (params = {}) => {
    const queryParams = new URLSearchParams(params).toString();
    return apiClient.get(`/admin/cases${queryParams ? `?${queryParams}` : ''}`);
  },

  createCase: (data) => apiClient.post('/admin/cases', data),

  assignCase: (caseId, data) => apiClient.patch(`/admin/cases/${caseId}/assign`, data),

  addCaseComment: (caseId, data) => apiClient.post(`/admin/cases/${caseId}/comments`, data),

  getCaseComments: (caseId) => apiClient.get(`/admin/cases/${caseId}/comments`),

  resolveCase: (caseId, data) => apiClient.patch(`/admin/cases/${caseId}/resolve`, data),

  // ==========================================
  // AUDIT LOGS
  // ==========================================
  getAuditLogs: (params = {}) => {
    return apiClient.get('/admin/audit-logs', { params });
  },

  // ==========================================
  // DEAD LETTER QUEUE (DLQ)
  // ==========================================
  getDLQ: (params = {}) => {
    return apiClient.get('/admin/dlq', { params });
  },

  retryDLQ: (jobId) => apiClient.post(`/admin/dlq/${jobId}/retry`),

  purgeDLQ: (jobId) => apiClient.delete(`/admin/dlq/${jobId}`),

  // Digitap KYC (canonical paths; /kyc/digio/* still aliases on backend)
  initiateDigioKYC: (applicationId, data = {}) =>
    apiClient.post(`/kyc/digitap/initiate/${applicationId}`, data),

  verifyPan: (userId, data) =>
    apiClient.post(`/kyc/digitap/pan/verify/${userId}`, data),

  manualVerifyPan: (userId, data) =>
    apiClient.post(`/kyc/digitap/pan/manual-verify/${userId}`, data),

  manualVerifyBankDetails: (applicationId, data) =>
    apiClient.post(`/kyc/digitap/bank/manual-verify/${applicationId}`, data),

  manualVerifyMandate: (applicationId, data) =>
    apiClient.post(`/kyc/digio/mandate/manual-verify/${applicationId}`, data),

  updateDisbursalBankDetails: (applicationId, data) =>
    apiClient.put(`/kyc/digitap/bank/update/${applicationId}`, data),

  faceMatch: (applicationId) =>
    apiClient.post(`/kyc/digitap/facematch/${applicationId}`),

  rejectSelfie: (applicationId, data) =>
    apiClient.post(`/kyc/selfie/reject/${applicationId}`, data),

  livenessCheck: (applicationId) =>
    apiClient.post(`/kyc/digitap/liveness/${applicationId}`),

  initiateEsign: (applicationId, data = {}) =>
    apiClient.post(`/kyc/digitap/esign/${applicationId}`, data),

  checkEsignStatus: (applicationId) =>
    apiClient.post(`/kyc/digitap/esign/${applicationId}/status`),

  initiateMandate: (applicationId, data = {}) =>
    apiClient.post(`/kyc/digio/mandate/${applicationId}`, {
      mandate_type: 'NACH',
      ...data,
    }),

  resendMandateAuthLink: (applicationId) =>
    apiClient.post(`/kyc/digio/mandate/${applicationId}/resend`),

  verifyEmployment: (applicationId, data) =>
    apiClient.post(`/kyc/digitap/employment/verify/${applicationId}`, data, {
      timeout: 75000,
    }),

  sendOfficeEmailOTP: (userId, data) =>
    apiClient.post(`/admin/users/${userId}/send-office-otp`, data),

  verifyOfficeEmailOTP: (userId, data) =>
    apiClient.post(`/admin/users/${userId}/verify-office-otp`, data),

  verifyOfficeEmailViaAPI: (userId, data) =>
    apiClient.post(`/admin/users/${userId}/verify-office-email-api`, data),

  // ==========================================
  // CUSTOMER DOCUMENT REQUESTS (WHATSAPP / LINK)
  // ==========================================
  createDocumentRequest: (applicationId, data) =>
    apiClient.post(`/admin/applications/${applicationId}/document-requests`, data),

  listDocumentRequests: (applicationId) =>
    apiClient.get(`/admin/applications/${applicationId}/document-requests`),

  updateDocumentRequestStatus: (requestId, data) =>
    apiClient.patch(`/admin/document-requests/${requestId}`, data),

  updateDocumentRequestItemStatus: (requestId, itemId, data) =>
    apiClient.patch(`/admin/document-requests/${requestId}/items/${itemId}`, data),
};
