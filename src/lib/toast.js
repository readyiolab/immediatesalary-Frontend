/**
 * Universal in-app toast helper
 * Integrates with NotificationContext via window.__appToast
 */
export const toast = {
  success: (message, title = 'Success') => {
    if (typeof window !== 'undefined' && typeof window.__appToast === 'function') {
      window.__appToast(title, message);
    } else {
      console.log(`[Toast Success] ${title}: ${message}`);
    }
  },
  error: (message, title = 'Error') => {
    if (typeof window !== 'undefined' && typeof window.__appToast === 'function') {
      window.__appToast(title, message);
    } else {
      console.error(`[Toast Error] ${title}: ${message}`);
    }
  },
  info: (message, title = 'Info') => {
    if (typeof window !== 'undefined' && typeof window.__appToast === 'function') {
      window.__appToast(title, message);
    } else {
      console.log(`[Toast Info] ${title}: ${message}`);
    }
  },
};

export default toast;
