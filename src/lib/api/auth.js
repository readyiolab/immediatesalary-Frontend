import apiClient from './config';

export const authAPI = {
  // Check Availability (pass excludeUserId when filling on behalf of a customer — DSA / assisted)
  checkAvailability: (identifier, excludeUserId = null) => {
    const params = new URLSearchParams({ identifier });
    if (excludeUserId != null && excludeUserId !== '') {
      params.set('excludeUserId', String(excludeUserId));
    }
    return apiClient.get(`/auth/check-availability?${params.toString()}`);
  },

  // Login - Send OTP (unified: creates account if new)
  login: (data) => apiClient.post('/auth/login', data),

  // Verify Login OTP
  verifyLogin: (data) => apiClient.post('/auth/login/verify', data),

  // Resend OTP
  resendOTP: (data) => apiClient.post('/auth/otp/resend', data),

  // Refresh Token - no body needed, refresh token is in HTTP-only cookie
  refreshToken: () => apiClient.post('/auth/token/refresh', {}),

  // Logout - no body needed, refresh token is in HTTP-only cookie
  logout: () => apiClient.post('/auth/logout', {}),

  // Get Current User
  getCurrentUser: () => apiClient.get('/auth/me'),

  // Update Profile
  updateProfile: (data) => apiClient.post('/auth/profile/update', data),

  // Setup 2FA
  setup2FA: (data) => apiClient.post('/auth/2fa/setup', data),

  // Verify 2FA
  verify2FA: (data) => apiClient.post('/auth/2fa/verify', data),

  // Disable 2FA
  disable2FA: (data) => apiClient.post('/auth/2fa/disable', data),

  // Personal Email Verification (targetUserId = assisted fill on behalf of customer)
  sendPersonalEmailOTP: (email, targetUserId = null) =>
    apiClient.post('/auth/personal-email/verify/send', {
      email,
      ...(targetUserId != null ? { targetUserId } : {}),
    }),
  verifyPersonalEmailOTP: (data, targetUserId = null) =>
    apiClient.post('/auth/personal-email/verify/confirm', {
      ...data,
      ...(targetUserId != null ? { targetUserId } : {}),
    }),

  sendOfficeEmailOTP: (email) =>
    apiClient.post('/auth/office-email/verify/send', { email }),
  verifyOfficeEmailOTP: (data) =>
    apiClient.post('/auth/office-email/verify/confirm', data),
  verifyOfficeEmailViaAPI: (email) =>
    apiClient.post('/auth/office-email/verify-api', { email }),


  // Mobile Number Verification
  sendMobileOTP: (data) => apiClient.post('/auth/mobile/verify/send', data),
  verifyMobileOTP: (data) => apiClient.post('/auth/mobile/verify/confirm', data),

  // Referral Stats
  getReferralStats: () => apiClient.get('/auth/referral/stats'),
};
