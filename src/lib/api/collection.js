import apiClient from './config';

export const collectionAPI = {
  // ==========================================
  // OVERDUE & PENALTY
  // ==========================================

  // Get all overdue repayments with penalty calculations
  getOverdueRepayments: (params = {}) => {
    const p = { ...params };
    // Prefer _t for cache bust (middleware strips it); keep _ for older callers
    if (p.search && !p._t) p._t = Date.now();
    const queryParams = new URLSearchParams(p).toString();
    return apiClient.get(`/admin/collection/overdue${queryParams ? `?${queryParams}` : ''}`);
  },

  // Get penalty details for a specific repayment
  getPenaltyDetails: (repaymentId) =>
    apiClient.get(`/admin/collection/penalty/${repaymentId}`),

  // Manually trigger daily penalty calculation
  applyDailyPenalties: () =>
    apiClient.post('/admin/collection/penalty/apply'),

  // ==========================================
  // BORROWER CONTACT
  // ==========================================

  // Get borrower contact information
  getBorrowerContact: (userId) =>
    apiClient.get(`/admin/collection/borrower/${userId}/contact`),

  // ==========================================
  // COLLECTION REMARKS
  // ==========================================

  // Add a collection remark
  addCollectionRemark: (data) =>
    apiClient.post('/admin/collection/remarks', data),

  // Get collection remarks for a loan
  getCollectionRemarks: (loanApplicationId) =>
    apiClient.get(`/admin/collection/remarks/${loanApplicationId}`),

  // ==========================================
  // FOLLOW-UP
  // ==========================================

  // Update follow-up status
  updateFollowUpStatus: (data) =>
    apiClient.put('/admin/collection/followup', data),

  // ==========================================
  // REPORTS & DASHBOARD
  // ==========================================

  // Generate overdue report
  generateOverdueReport: (params = {}) => {
    const queryParams = new URLSearchParams(params).toString();
    return apiClient.get(`/admin/collection/report${queryParams ? `?${queryParams}` : ''}`);
  },

  // Get collection dashboard statistics
  getCollectionDashboard: (params = {}) =>
    apiClient.get('/admin/collection/dashboard', { params }),

  // Daily Collection Dashboard (ledger-accurate)
  getDailyCollections: (params = {}) =>
    apiClient.get('/admin/collection/daily-collections', { params }),

  getDailyCollectionSummary: (params = {}) =>
    apiClient.get('/admin/collection/daily-collections/summary', { params }),

  getDailyCollectionCustomerHistory: (userId, params = {}) =>
    apiClient.get(`/admin/collection/daily-collections/customer/${userId}`, { params }),

  exportDailyCollections: (params = {}) =>
    apiClient.get('/admin/collection/daily-collections/export', {
      params,
      responseType: 'blob',
    }),

  // Pending Collection MIS export (CSV / XLSX blob)
  exportPendingCollectionMIS: (params = {}) =>
    apiClient.get('/admin/collection/mis/pending-export', {
      params,
      responseType: 'blob',
    }),

  // ==========================================
  // PROMISE TO PAY (PTP)
  // ==========================================
  recordPTP: (data) => apiClient.post('/admin/collection/ptp', data),
  getPTPs: (params = {}) => {
    const queryParams = new URLSearchParams(params).toString();
    return apiClient.get(`/admin/collection/ptp${queryParams ? `?${queryParams}` : ''}`);
  },
  updatePTPStatus: (id, data) => apiClient.patch(`/admin/collection/ptp/${id}/status`, data),

  // ==========================================
  // SETTLEMENTS (MAKER-CHECKER)
  // ==========================================
  requestSettlement: (data) => apiClient.post('/admin/collection/settlement/request', data),
  getSettlements: (params = {}) => {
    const queryParams = new URLSearchParams(params).toString();
    return apiClient.get(`/admin/collection/settlements${queryParams ? `?${queryParams}` : ''}`);
  },
  actionSettlement: (id, data) => apiClient.patch(`/admin/collection/settlement/${id}/action`, data),
  searchLoans: (query, config = {}) =>
    apiClient.get('/admin/collection/search-loans', {
      params: { query: query ?? '', _: Date.now() },
      ...config,
    }),
  getSettlementDetails: (loanApplicationId) => apiClient.get(`/admin/collection/settlement-details/${loanApplicationId}`),
  recordSettlementPayment: (id, data) => apiClient.post(`/admin/collection/settlement/${id}/record-payment`, data),

  // ==========================================
  // COLLECTION PUNCH (maker-checker)
  // ==========================================
  getCollectionPunchPrefill: (applicationId, asOfDate) =>
    apiClient.get(`/admin/collection/punch/${applicationId}/prefill`, {
      params: asOfDate ? { asOfDate } : undefined,
    }),
  submitCollectionPunch: (data) => apiClient.post('/admin/collection/punch', data),
  updateCollectionPunch: (id, data) => apiClient.patch(`/admin/collection/punch/${id}`, data),
  getPendingCollectionPunches: (params = {}) => {
    const queryParams = new URLSearchParams(params).toString();
    return apiClient.get(`/admin/collection/punch/pending${queryParams ? `?${queryParams}` : ''}`);
  },
  getApprovalSummary: ({ force = false } = {}) =>
    apiClient.get('/admin/collection/approvals/summary', force ? { params: { _t: Date.now() } } : undefined),
  approveCollectionPunch: (id, data) => apiClient.post(`/admin/collection/punch/${id}/approve`, data),
  rejectCollectionPunch: (id, data) => apiClient.post(`/admin/collection/punch/${id}/reject`, data),

  // Targets / risk
  listCollectionTargets: (params = {}) => apiClient.get('/admin/collection/targets', { params }),
  upsertCollectionTarget: (data) => apiClient.post('/admin/collection/targets', data),
  getCustomerRisk: (loanApplicationId, { refresh = false } = {}) =>
    apiClient.get(`/admin/collection/risk/${loanApplicationId}`, {
      params: refresh ? { refresh: 1 } : undefined,
    }),

  // ==========================================
  // BUCKETS / AGENTS / TODAY WORK
  // ==========================================
  getBuckets: () => apiClient.get('/admin/collection/buckets'),
  getCollectionAgents: () => apiClient.get('/admin/collection/agents'),
  upsertCollectionAgent: (data) => apiClient.post('/admin/collection/agents', data),
  allocateAgents: () => apiClient.post('/admin/collection/buckets/allocate'),
  getCollectionTeam: () => apiClient.get('/admin/collection/team'),
  getTodayWork: (params = {}) =>
    apiClient.get('/admin/collection/today-work', { params }),
  exportCollectorProductivity: (params = {}) =>
    apiClient.get('/admin/collection/mis/productivity-export', {
      params,
      responseType: 'blob',
    }),

  // ==========================================
  // BUREAU REPORTING
  // ==========================================
  getBureauExportHistory: () => apiClient.get('/admin/collection/bureau/history'),
  exportBureauReport: (data) => apiClient.post('/admin/collection/bureau/export', data),

  // ==========================================
  // LEGAL NOTICE BATCHES
  // ==========================================
  getLegalNoticeEligibleLoans: (params = {}) =>
    apiClient.get('/admin/collection/legal-notices/eligible', { params }),
  createLegalNoticeBatch: (data) =>
    apiClient.post('/admin/collection/legal-notices/batches', data, { timeout: 120000 }),
  getLegalNoticeBatches: () =>
    apiClient.get('/admin/collection/legal-notices/batches'),
  getLegalNoticeBatch: (batchId) =>
    apiClient.get(`/admin/collection/legal-notices/batches/${batchId}`),
  sendLegalNoticeBatch: (batchId, data) =>
    apiClient.post(`/admin/collection/legal-notices/batches/${batchId}/send`, data),
  downloadLegalNoticePdf: (batchId, noticeId) =>
    apiClient.get(`/admin/collection/legal-notices/batches/${batchId}/notices/${noticeId}/pdf`, {
      responseType: 'blob',
      timeout: 120000,
    }),
};
