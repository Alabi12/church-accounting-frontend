// src/services/budgets.js
import api from './api';

export const budgetService = {
  // ---- Treasurer (create/edit side) ----

  getBudgets: async (params = {}) => {
    const res = await api.get('/treasurer/budgets', { params });
    return res.data;
  },

  getBudget: async (id) => {
    const res = await api.get(`/treasurer/budgets/${id}`);
    return res.data;
  },

  createBudget: async (data) => {
    const res = await api.post('/treasurer/budgets', data);
    return res.data;
  },

  updateBudget: async (id, data) => {
    const res = await api.put(`/treasurer/budgets/${id}`, data);
    return res.data;
  },

  deleteBudget: async (id) => {
    const res = await api.delete(`/treasurer/budgets/${id}/delete`);
    return res.data;
  },

  submitBudgetForApproval: async (id) => {
    const res = await api.post(`/treasurer/budgets/${id}/submit`);
    return res.data;
  },

  getBudgetVariance: async (params = {}) => {
    const res = await api.get('/treasurer/budget-variance', { params });
    return res.data;
  },

  // ---- Pastor (approval side) ----

  getPendingBudgets: async () => {
    const res = await api.get('/pastor/pending-budgets');
    return res.data;
  },

  getApprovedBudgets: async () => {
    const res = await api.get('/pastor/approved-budgets');
    return res.data;
  },

  getRejectedBudgets: async () => {
    const res = await api.get('/pastor/rejected-budgets');
    return res.data;
  },

  getBudgetForReview: async (id) => {
    const res = await api.get(`/pastor/budgets/${id}`);
    return res.data;
  },

  approveBudget: async (id, approvedAmount = null) => {
    const res = await api.post(`/pastor/budgets/${id}/approve`, {
      approved_amount: approvedAmount,
    });
    return res.data;
  },

  rejectBudget: async (id, reason) => {
    const res = await api.post(`/pastor/budgets/${id}/reject`, { reason });
    return res.data;
  },

  // ---- Shared ----

  getBudgetStats: async () => {
    const res = await api.get('/pastor/dashboard-stats');
    return res.data;
  },
};

export default budgetService;