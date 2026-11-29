import apiClient from './config';

export const paymentAPI = {
  /**
   * Initiate repayment checkout (Razorpay order when PG enabled, else legacy Easebuzz).
   * @param {number|string} applicationId
   * @param {{ mode: 'full'|'part', repaymentId?: number, amount?: number, accept_partial_payment?: boolean }} data
   */
  initiateRepayment: (applicationId, data) =>
    apiClient.post(`/payment/repayment/${applicationId}/initiate`, data),

  /**
   * Verify Razorpay Checkout payment signature and settle.
   * @param {{ razorpay_order_id: string, razorpay_payment_id: string, razorpay_signature: string, txnid?: string }} data
   */
  verifyRazorpayPayment: (data) =>
    apiClient.post('/payment/razorpay/verify', data),

  getTransactionStatus: (txnid) =>
    apiClient.get(`/payment/transaction/${encodeURIComponent(txnid)}/status`),

  /**
   * Query live EasyCollect link status (legacy).
   * @param {string} txnid
   */
  getEasycollectStatus: (txnid) =>
    apiClient.get(`/payment/easycollect/status/${encodeURIComponent(txnid)}`),

  /**
   * Generate a collection payment link (Razorpay payment link when PG enabled).
   * Prefers /payment/razorpay/create-link; falls back path still works via EasyCollect route.
   * @param {object} data
   */
  createCollectionPaymentLink: (data) =>
    apiClient.post('/payment/razorpay/create-link', data).catch((err) => {
      if (err?.response?.status === 404) {
        return apiClient.post('/payment/easycollect/create-link', data);
      }
      throw err;
    }),
};
