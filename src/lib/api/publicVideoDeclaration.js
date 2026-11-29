import apiClient from './config';

export const publicVideoDeclarationAPI = {
  getLink: (token) =>
    apiClient.get(`/public/video-declaration/${encodeURIComponent(token)}`),

  upload: (token, file, onUploadProgress) => {
    const form = new FormData();
    form.append('file', file);
    return apiClient.post(
      `/public/video-declaration/${encodeURIComponent(token)}/upload`,
      form,
      { onUploadProgress, timeout: 120000 }
    );
  },

  submit: (token, videoUrl) =>
    apiClient.post(`/public/video-declaration/${encodeURIComponent(token)}/submit`, {
      videoUrl,
    }),
};
