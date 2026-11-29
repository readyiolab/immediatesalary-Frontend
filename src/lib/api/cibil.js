import api from './config';

function downloadBlob(response, fallbackName) {
  const fileName =
    response.headers['content-disposition']?.split('filename=')[1]?.replace(/"/g, '') ||
    fallbackName;
  const url = window.URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

/** When responseType=blob, API error JSON arrives as a Blob — parse it for a real message. */
async function messageFromBlobError(err, fallback) {
  const data = err?.response?.data ?? err?.data ?? err;
  if (data instanceof Blob) {
    try {
      const text = await data.text();
      const json = JSON.parse(text);
      return json.message || json.error || fallback;
    } catch (_) {
      return fallback;
    }
  }
  if (typeof data === 'object' && data?.message) return data.message;
  if (typeof err?.message === 'string' && err.message !== 'Request failed with status code 400') {
    return err.message;
  }
  return fallback;
}

export const cibilApi = {
  downloadTemplate: async () => {
    const response = await api.get('/cibil/template', { responseType: 'blob' });
    downloadBlob(response, 'CIBIL_Input_Template.xlsx');
  },

  generateFromManual: async (data, config) => {
    const response = await api.post(
      '/cibil/generate-tudf',
      { data, config },
      { responseType: 'blob' }
    );
    downloadBlob(response, 'CIBIL_Manual_Report.txt');
    return response.data;
  },

  generateFromDB: async (filters, config) => {
    const response = await api.post(
      '/cibil/generate-from-db',
      { ...filters, config },
      { responseType: 'blob' }
    );
    downloadBlob(response, 'CIBIL_Report.txt');
  },

  validateHealth: async (filters) => api.post('/cibil/validate-db', filters),

  getHeaderDefaults: async () => api.get('/cibil/header-defaults'),

  createCycle: async (payload) => api.post('/cibil/reporting-cycles', payload),

  listCycles: async (params = {}) =>
    api.get('/cibil/reporting-cycles', { params }),

  getCycle: async (id) => api.get(`/cibil/reporting-cycles/${id}`),

  loadCycle: async (id) => api.post(`/cibil/reporting-cycles/${id}/load`),

  getCycleGrid: async (id, params = {}) =>
    api.get(`/cibil/reporting-cycles/${id}/grid`, { params }),

  getValidationErrors: async (id, params = {}) =>
    api.get(`/cibil/reporting-cycles/${id}/validation-errors`, { params }),

  generateCycle: async (id) => api.post(`/cibil/reporting-cycles/${id}/generate`),

  downloadCycle: async (id) => {
    try {
      const response = await api.get(`/cibil/reporting-cycles/${id}/download`, {
        responseType: 'blob',
      });
      const ct = response.headers?.['content-type'] || '';
      if (ct.includes('application/json')) {
        const text = await response.data.text();
        const json = JSON.parse(text);
        throw new Error(json.message || 'Download failed');
      }
      downloadBlob(response, 'CIBIL_Report.xlsx');
    } catch (err) {
      const message = await messageFromBlobError(
        err,
        'Excel download failed. Load from LOS first, fix invalid rows, then try again.'
      );
      throw new Error(message);
    }
  },

  submitCycle: async (id, body = {}) =>
    api.post(`/cibil/reporting-cycles/${id}/submit`, body),
};

export default cibilApi;
