import apiClient from './config';

export const publicDocumentAPI = {
  // Fetch document request details by public token
  getRequest: (token) =>
    apiClient.get(`/public/document-requests/${encodeURIComponent(token)}`),

  // Upload a document for a specific requested item
  uploadDocument: (token, itemId, file, onUploadProgress) => {
    const formData = new FormData();
    formData.append('itemId', itemId);
    formData.append('file', file);

    return apiClient.post(
      `/public/document-requests/${encodeURIComponent(token)}/upload`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress,
      }
    );
  },

  // Final submit documents
  submitDocuments: (token, data = {}) =>
    apiClient.post(`/public/document-requests/${encodeURIComponent(token)}/submit`, data),
};

export default publicDocumentAPI;
