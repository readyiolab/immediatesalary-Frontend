import api from './config';

/**
 * Offer API - Customer side
 */
export const offerAPI = {
    // Get offer details
    getOffer: async (applicationId) => {
        const response = await api.get(`/loan/offers/${applicationId}`);
        return response;
    },

    // Accept offer with video (legacy - via multer)
    acceptOffer: async (applicationId, videoFile) => {
        const formData = new FormData();
        formData.append('video', videoFile);

        const response = await api.post(`/loan/offers/${applicationId}/accept`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        return response;
    },

    // Accept offer with video URL (direct upload)
    acceptOfferWithUrl: async (applicationId, videoUrl) => {
        const response = await api.post(`/loan/offers/${applicationId}/accept`, {
            video_url: videoUrl,
        });
        return response;
    },

    // Reject offer
    rejectOffer: async (applicationId, rejectionReason) => {
        const response = await api.post(`/loan/offers/${applicationId}/reject`, {
            rejection_reason: rejectionReason
        });
        return response;
    },

    // Ask the team to change amount / tenure (payload: requested_amount, requested_tenure_days | requested_repayment_date, customer_note)
    requestRevision: async (applicationId, payload) => {
        const response = await api.post(`/loan/offers/${applicationId}/request-revision`, payload);
        return response;
    },

    // Admin: Send offer
    sendOffer: async (applicationId, offerData) => {
        const response = await api.post(`/loan/offers/${applicationId}/send`, offerData);
        return response;
    },

    // Admin: customer change requests for an offer
    getRevisionRequests: async (applicationId) => {
        const response = await api.get(`/loan/offers/${applicationId}/revisions`);
        return response;
    }
};

export default offerAPI;
