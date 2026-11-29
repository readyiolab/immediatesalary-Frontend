import api from './config';

/**
 * Role Management API
 */
export const roleAPI = {
    // Get all roles
    getRoles: async (params = {}) => {
        const response = await api.get('/admin/roles', { params });
        return response;
    },

    // Get single role
    getRole: async (id) => {
        const response = await api.get(`/admin/roles/${id}`);
        return response;
    },

    // Create role
    createRole: async (data) => {
        const response = await api.post('/admin/roles', data);
        return response;
    },

    // Update role
    updateRole: async (id, data) => {
        const response = await api.put(`/admin/roles/${id}`, data);
        return response;
    },

    // Delete role
    deleteRole: async (id) => {
        const response = await api.delete(`/admin/roles/${id}`);
        return response;
    },

    // Get all statuses
    getAllStatuses: async () => {
        const response = await api.get('/admin/roles/statuses/all');
        return response;
    },

    // Get my accessible statuses
    getMyStatuses: async () => {
        const response = await api.get('/admin/roles/statuses/my-access');
        return response;
    },

    // Get all admin users (supports page, limit, q)
    getAdminUsers: async (params = {}) => {
        const response = await api.get('/admin/roles/users/all', { params });
        return response;
    },

    // Create admin user
    createAdminUser: async (data) => {
        const response = await api.post('/admin/roles/users', data);
        return response;
    },

    // Update admin user
    updateAdminUser: async (id, data) => {
        const response = await api.put(`/admin/roles/users/${id}`, data);
        return response;
    },

    // Delete admin user
    deleteAdminUser: async (id) => {
        const response = await api.delete(`/admin/roles/users/${id}`);
        return response;
    },

    // Reset admin user password
    resetAdminUserPassword: async (id, password) => {
        const response = await api.post(`/admin/roles/users/${id}/reset-password`, { password });
        return response;
    },

    // Get single admin user
    getAdminUser: async (id) => {
        const response = await api.get(`/admin/roles/users/${id}`);
        return response;
    },

    // Get permission catalog
    getPermissionCatalog: async () => {
        const response = await api.get('/admin/permissions/catalog');
        return response;
    },

};

export default { roleAPI };
