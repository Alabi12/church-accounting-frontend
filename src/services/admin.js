import api from './api';

// Retry utility for API calls
async function withRetry(apiCall, maxRetries = 3, baseDelay = 1000) {
  let lastError;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await apiCall();
    } catch (error) {
      lastError = error;
      if (error.response?.status === 429 && i < maxRetries - 1) {
        const delay = baseDelay * Math.pow(2, i);
        console.log(`Rate limited. Retrying in ${delay}ms... (Attempt ${i + 2}/${maxRetries})`);
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

export const adminService = {
  // ==================== USER MANAGEMENT ====================
  getUsers: async (params = {}) => {
    const queryParams = new URLSearchParams();
    if (params.page) queryParams.append('page', params.page);
    if (params.perPage) queryParams.append('perPage', params.perPage);
    if (params.role) queryParams.append('role', params.role);
    if (params.status) queryParams.append('status', params.status);
    if (params.search) queryParams.append('search', params.search);
    const response = await api.get(`/admin/users?${queryParams.toString()}`);
    return response.data;
  },

  getUser: async (id) => {
    const response = await api.get(`/admin/users/${id}`);
    return response.data;
  },

  createUser: async (data) => {
    const response = await api.post('/admin/users', data);
    return response.data;
  },

  updateUser: async (id, data) => {
    const response = await api.put(`/admin/users/${id}`, data);
    return response.data;
  },

  deleteUser: async (id) => {
    const response = await api.delete(`/admin/users/${id}`);
    return response.data;
  },

  toggleUserStatus: async (id, isActive) => {
    const response = await api.patch(`/admin/users/${id}/status`, { isActive });
    return response.data;
  },

  checkUsername: async (username) => {
    try {
      const response = await api.get(`/admin/users/check-username/${username}`);
      return response.data;
    } catch {
      return { available: true, message: 'Username check failed, will validate on submit' };
    }
  },

  exportUsers: async (filters = {}) => {
    const queryParams = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) queryParams.append(key, value);
    });
    const response = await api.get(`/admin/users/export?${queryParams.toString()}`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.download = `users_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
    return true;
  },

  // ==================== AUDIT LOGS ====================
  getAuditLogs: async (params = {}) => {
    const queryParams = new URLSearchParams();
    if (params.page) queryParams.append('page', params.page);
    if (params.perPage) queryParams.append('perPage', params.perPage);
    if (params.userId) queryParams.append('userId', params.userId);
    if (params.action) queryParams.append('action', params.action);
    if (params.resource) queryParams.append('resource', params.resource);
    if (params.startDate) queryParams.append('startDate', params.startDate);
    if (params.endDate) queryParams.append('endDate', params.endDate);
    if (params.search) queryParams.append('search', params.search);
    const response = await api.get(`/admin/audit-logs?${queryParams.toString()}`);
    return response.data;
  },

  exportAuditLogs: async (filters = {}) => {
    const queryParams = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) queryParams.append(key, value);
    });
    const response = await api.get(`/admin/audit-logs/export?${queryParams.toString()}`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.download = `audit_logs_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
    return true;
  },

  // ==================== SYSTEM SETTINGS ====================
  getSystemSettings: async () => {
    const response = await api.get('/admin/settings');
    return response.data;
  },

  updateSystemSettings: async (data) => {
    const response = await api.put('/admin/settings', data);
    return response.data;
  },

  // ==================== ROLES & PERMISSIONS ====================
  getRoles: async () => {
    const response = await api.get('/admin/roles');
    return response.data;
  },

  createRole: async (data) => {
    const response = await api.post('/admin/roles', data);
    return response.data;
  },

  updateRole: async (id, data) => {
    const response = await api.put(`/admin/roles/${id}`, data);
    return response.data;
  },

  deleteRole: async (id) => {
    const response = await api.delete(`/admin/roles/${id}`);
    return response.data;
  },

  getAllPermissions: async () => {
    const response = await api.get('/admin/permissions');
    return response.data;
  },

  getRolePermissions: async () => {
    const response = await api.get('/admin/role-permissions');
    return response.data;
  },

  updateRolePermissions: async (data) => {
    const response = await api.put('/admin/role-permissions', data);
    return response.data;
  },

  // ==================== CHURCH MANAGEMENT ====================
  getChurches: async () => {
    const response = await api.get('/churches');
    return response.data;
  },

  getChurch: async (id) => {
    const response = await api.get(`/churches/${id}`);
    return response.data;
  },

  createChurch: async (data) => {
    // Backend auto-seeds the standard chart on creation
    const response = await api.post('/churches', data);
    return response.data;
  },

  updateChurch: async (id, data) => {
    const response = await api.put(`/churches/${id}`, data);
    return response.data;
  },

  deleteChurch: async (id) => {
    const response = await api.delete(`/churches/${id}`);
    return response.data;
  },

  getChurchStats: async (churchId) => {
    const response = await api.get(`/churches/${churchId}/stats`);
    return response.data;
  },

  // ==================== CHURCH ACCOUNTS (NEW) ====================
  /**
   * List a church's chart of accounts (admin view).
   */
  getChurchAccounts: async (churchId) => {
    const response = await api.get(`/admin/churches/${churchId}/accounts`);
    return response.data;
  },

  /**
   * Seed the standard chart for an existing church that has none.
   * Returns { created, skipped, errors, message }.
   */
  seedChurchAccounts: async (churchId) => {
    const response = await api.post(`/admin/churches/${churchId}/seed-accounts`);
    return response.data;
  },

  // ==================== CHURCH SETTINGS (current user's church) ====================
  getChurchSettings: async () => {
    const response = await api.get('/admin/church');
    return response.data;
  },

  updateChurchSettings: async (data) => {
    const response = await api.put('/admin/church', data);
    return response.data;
  },

  // ==================== BACKUP ====================
  createBackup: async () => {
    const response = await api.post('/admin/backup');
    return response.data;
  },

  restoreBackup: async (backupId) => {
    const response = await api.post(`/admin/backup/${backupId}/restore`);
    return response.data;
  },

  getBackups: async () => {
    const response = await api.get('/admin/backups');
    return response.data;
  },

  downloadBackup: async (backupId) => {
    const response = await api.get(`/admin/backup/${backupId}/download`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.download = `backup_${backupId}.sql`;
    link.click();
    window.URL.revokeObjectURL(url);
    return true;
  },
};