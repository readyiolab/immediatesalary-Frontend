import apiClient from './config';

export const kycAPI = {
  // Get KYC Status
  getKYCStatus: (params) => apiClient.get('/kyc/status', { params }),

  // Customer self-serve Digitap DigiLocker (Aadhaar + PAN)
  customerInitiateDigilocker: (applicationId, data = {}) => {
    const isCleanObject =
      typeof data === 'object' &&
      data !== null &&
      !data.nativeEvent &&
      !(typeof Event !== 'undefined' && data instanceof Event);
    const payload = isCleanObject ? { ...data } : {};
    if ('force' in payload) {
      payload.force = payload.force === true;
    }
    return apiClient.post('/kyc/digitap/customer-initiate', {
      ...(applicationId ? { applicationId } : {}),
      ...payload,
    });
  },

  // Upload Selfie (legacy - via multer). Pass applicationId so terminal check uses the open case.
  uploadSelfie: (formData, targetUserId = null, applicationId = null) => {
    const qs = new URLSearchParams();
    if (targetUserId) qs.set('targetUserId', String(targetUserId));
    if (applicationId) qs.set('applicationId', String(applicationId));
    const q = qs.toString();
    return apiClient.post(`/kyc/selfie/upload${q ? `?${q}` : ''}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  // Save Selfie (direct upload - URL from Cloudinary)
  saveSelfie: (data) =>
    apiClient.post('/kyc/selfie/save', data),

  // Get Selfie Status
  getSelfieStatus: (params) => apiClient.get('/kyc/selfie/status', { params }),

  // Magic Link passwordless selfie verification
  magicVerify: (token) => 
    apiClient.get(`/kyc/selfie/magic-verify?token=${token}`),

  // Magic Link passwordless selfie upload
  magicUploadSelfie: (formData) =>
    apiClient.post('/kyc/selfie/magic-upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }),

  // Digitap e-sign status check & sync
  checkEsignStatus: (applicationId) =>
    apiClient.post(`/kyc/digitap/esign/${applicationId}/status`),

  // Initiate / fetch e-Mandate authorization link
  initiateMandate: (applicationId, data = {}) =>
    apiClient.post(`/kyc/mandate/${applicationId}`, {
      mandate_type: 'NACH',
      ...data,
    }),

  // After e-Mandate failure: customer updates bank then verifies (penny drop) before retry
  updateBankAfterMandateFailure: (applicationId, data = {}) =>
    apiClient.put(`/kyc/mandate/${applicationId}/bank`, {
      ifsc_code: data.ifsc_code || data.ifscCode,
      account_number: data.account_number || data.accountNumber,
    }),

  verifyBankAfterMandateFailure: (applicationId) =>
    apiClient.post(`/kyc/mandate/${applicationId}/bank/verify`),
};

