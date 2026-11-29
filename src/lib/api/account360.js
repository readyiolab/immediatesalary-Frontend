import apiClient from './config';

export const account360API = {
  getAccount360: (accountRef) =>
    apiClient.get(`/admin/accounts/${encodeURIComponent(accountRef)}/360`),

  createPtp: (accountRef, data) =>
    apiClient.post(`/admin/accounts/${encodeURIComponent(accountRef)}/ptp`, data),

  updatePtpStatus: (accountRef, ptpId, data) =>
    apiClient.patch(`/admin/accounts/${encodeURIComponent(accountRef)}/ptp/${ptpId}/status`, data),

  recordPartPayment: (accountRef, data) =>
    apiClient.post(`/admin/accounts/${encodeURIComponent(accountRef)}/part-payments`, data),

  requestSettlement: (accountRef, data) =>
    apiClient.post(`/admin/accounts/${encodeURIComponent(accountRef)}/settlements`, data),

  actionSettlement: (accountRef, settlementId, data) =>
    apiClient.patch(
      `/admin/accounts/${encodeURIComponent(accountRef)}/settlements/${settlementId}/action`,
      data
    ),

  recordSettlementPayment: (accountRef, settlementId, data) =>
    apiClient.post(
      `/admin/accounts/${encodeURIComponent(accountRef)}/settlements/${settlementId}/payment`,
      data
    ),

  requestPenaltyWaiver: (accountRef, data) =>
    apiClient.post(`/admin/accounts/${encodeURIComponent(accountRef)}/penalty-waivers`, data),

  actionPenaltyWaiver: (accountRef, waiverId, data) =>
    apiClient.patch(
      `/admin/accounts/${encodeURIComponent(accountRef)}/penalty-waivers/${waiverId}/action`,
      data
    ),

  addRemark: (accountRef, data) =>
    apiClient.post(`/admin/accounts/${encodeURIComponent(accountRef)}/remarks`, data),

  issueNoc: (accountRef) =>
    apiClient.post(`/admin/accounts/${encodeURIComponent(accountRef)}/noc/issue`),

  reissueNoc: (accountRef) =>
    apiClient.post(`/admin/accounts/${encodeURIComponent(accountRef)}/noc/reissue`),

  reissueSettlementLetter: (accountRef) =>
    apiClient.post(`/admin/accounts/${encodeURIComponent(accountRef)}/settlement-letter/reissue`),
};
