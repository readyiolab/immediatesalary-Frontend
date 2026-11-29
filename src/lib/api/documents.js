import apiClient from './config';

export const documentsAPI = {
  // Upload Bank Statement (legacy - via multer)
  uploadBankStatement: (formData, targetUserId = null) =>
    apiClient.post(`/documents/bank-statement/upload${targetUserId ? `?targetUserId=${targetUserId}` : ''}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }),

  // Save Bank Statement (direct upload - URL from Cloudinary)
  saveBankStatement: (data, targetUserId = null) =>
    apiClient.post('/documents/bank-statement/save', {
      ...data,
      ...(targetUserId != null ? { targetUserId } : {}),
    }),

  // Get Bank Statement Status
  getBankStatementStatus: (params) => apiClient.get('/documents/bank-statement/status', { params }),

  // Customer Digitap AA (bank connect)
  initiateAa: (data, targetUserId = null) =>
    apiClient.post('/documents/aa/initiate', {
      ...data,
      ...(targetUserId != null ? { targetUserId } : {}),
    }),
  getAaStatus: (params) => apiClient.get('/documents/aa/status', { params }),

  // Upload Residence Proof (legacy - via multer)
  uploadResidenceProof: (formData, targetUserId = null) =>
    apiClient.post(`/documents/residence-proof/upload${targetUserId ? `?targetUserId=${targetUserId}` : ''}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }),

  // Save Residence Proof (direct upload - URLs from Cloudinary)
  saveResidenceProof: (data, targetUserId = null) =>
    apiClient.post('/documents/residence-proof/save', {
      ...data,
      ...(targetUserId != null ? { targetUserId } : {}),
    }),

  // Get Residence Proof Status
  getResidenceProofStatus: (params) => apiClient.get('/documents/residence-proof/status', { params }),

  // Delete Residence Proof Document
  deleteResidenceProof: (documentId) =>
    apiClient.delete(`/documents/residence-proof/${documentId}`),

  // Add Reference
  addReference: (data) => apiClient.post('/documents/reference', data),

  // Get References
  getReferences: (params) => apiClient.get('/documents/reference', { params }),

  // Update Reference
  updateReference: (referenceId, data) =>
    apiClient.put(`/documents/reference/${referenceId}`, data),

  // Delete Reference
  deleteReference: (referenceId) =>
    apiClient.delete(`/documents/reference/${referenceId}`),

  // Add Disbursal Bank Details
  addBankDetails: (data) => apiClient.post('/documents/bank-details', data),

  // Get Disbursal Bank Details
  getBankDetails: (params) => apiClient.get('/documents/bank-details', { params }),

  // Upload Salary Slip (legacy - via multer)
  uploadSalarySlip: (formData, targetUserId = null) =>
    apiClient.post(`/documents/salary-slip/upload${targetUserId ? `?targetUserId=${targetUserId}` : ''}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }),

  // Save Salary Slip (direct upload - URL from Cloudinary)
  saveSalarySlip: (data, targetUserId = null) =>
    apiClient.post('/documents/salary-slip/save', {
      ...data,
      ...(targetUserId != null ? { targetUserId } : {}),
    }),

  getSalarySlips: (applicationId, targetUserId = null) => {
    const params = new URLSearchParams();
    if (applicationId) params.append('loanApplicationId', applicationId);
    if (targetUserId) params.append('targetUserId', targetUserId);
    const queryString = params.toString();
    return apiClient.get(`/documents/salary-slips${queryString ? `?${queryString}` : ''}`);
  },

  // Download document with proper headers (proxy through backend)
  getDownloadUrl: (documentType, applicationNumber, originalUrl, fileFormat = null) => {
    const baseUrl = apiClient.defaults.baseURL || '/api/v1';
    const encodedUrl = encodeURIComponent(originalUrl);
    const formatParam = fileFormat ? `&format=${encodeURIComponent(fileFormat)}` : '';
    return `${baseUrl}/documents/download/${documentType}/${applicationNumber}?url=${encodedUrl}${formatParam}`;
  },

  // Generate CAM PDF
  generateCAM: (applicationId) => 
    apiClient.get(`/documents/cam/${applicationId}`, { responseType: 'blob' }),
    
  // Generate Sanction Letter PDF
  generateSanctionLetter: (applicationId) =>
    apiClient.get(`/documents/sanction-letter/${applicationId}`, { responseType: 'blob' }),

  // Download all application documents as a ZIP (original bytes)
  // Cache-bust with _ts only — do not send Pragma/Cache-Control (CORS preflight blocks them).
  downloadAllDocuments: (applicationId) =>
    apiClient.get(`/documents/download-all/${encodeURIComponent(applicationId)}`, {
      params: { _ts: Date.now() },
    }),

  getDocumentZipJob: (applicationId, jobId) =>
    apiClient.get(`/documents/download-all/${encodeURIComponent(applicationId)}/jobs/${jobId}`, {
      params: { _ts: Date.now() },
    }),

  downloadDocumentZipFile: (applicationId, jobId, onDownloadProgress) =>
    apiClient.get(`/documents/download-all/${encodeURIComponent(applicationId)}/jobs/${jobId}/file`, {
      responseType: 'blob',
      timeout: 10 * 60 * 1000,
      onDownloadProgress,
      params: { _ts: Date.now() },
    }),

  // Get Document Vault (Signed Agreements, NOC, etc.)
  getDocumentVault: () => apiClient.get('/documents/vault'),
};
