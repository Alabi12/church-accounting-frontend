// src/services/accountant.js
import api from './api';

export const accountantService = {
  // ==================== DASHBOARD ====================
  getDashboardStats: async (params = {}) => {
    try {
      const response = await api.get('/accounting/dashboard-stats', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      return {
        totalIncome: 0,
        totalExpenses: 0,
        netIncome: 0,
        accountCounts: {},
        journalEntryStats: { posted: 0, draft: 0, pending: 0, void: 0 },
        recentEntries: 0,
        incomeByCategory: [],
        expenseByCategory: [],
        cashBalance: 0,
        bankBalance: 0,
        assetBalance: 0,
        liabilityBalance: 0,
        equityBalance: 0,
      };
    }
  },

  getRecentEntries: async (limit = 5) => {
    try {
      const response = await api.get(`/accounting/recent-entries?limit=${limit}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching recent entries:', error);
      return { entries: [] };
    }
  },

  getMonthlyTrend: async () => {
    try {
      const response = await api.get('/accounting/monthly-trend');
      return response.data;
    } catch (error) {
      console.error('Error fetching monthly trend:', error);
      return [];
    }
  },

  // ==================== ACCOUNTS ====================
  seedChartOfAccounts: async () => {
    const response = await api.post('/accounting/seed-chart-of-accounts');
    return response.data;
  },

  createAccount: async (data) => {
    try {
      const response = await api.post('/accounting/accounts', data);
      return response.data;
    } catch (error) {
      console.error('Error creating account:', error);
      throw error;
    }
  },

  updateAccount: async (id, data) => {
    try {
      const response = await api.put(`/accounting/accounts/${id}`, data);
      return response.data;
    } catch (error) {
      console.error('Error updating account:', error);
      throw error;
    }
  },

  deleteAccount: async (id) => {
    try {
      const response = await api.delete(`/accounting/accounts/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting account:', error);
      throw error;
    }
  },

  toggleAccountStatus: async (id, isActive) => {
    try {
      const response = await api.put(`/accounting/accounts/${id}/status`, { isActive });
      return response.data;
    } catch (error) {
      console.error('Error toggling account status:', error);
      throw error;
    }
  },

  getAccounts: async (params = {}) => {
    const queryParams = new URLSearchParams();
    if (params.page) queryParams.append('page', params.page);
    if (params.perPage) queryParams.append('perPage', params.perPage);
    if (params.type) queryParams.append('type', params.type);
    if (params.search) queryParams.append('search', params.search);
    if (params.isActive !== undefined) queryParams.append('isActive', params.isActive);

    const response = await api.get(`/accounting/accounts?${queryParams.toString()}`);
    return response.data;
  },

  getAccount: async (id) => {
    const response = await api.get(`/accounting/accounts/${id}`);
    return response.data;
  },

  getAccountBalances: async () => {
    try {
      const response = await api.get('/accounting/account-balances');
      return response.data;
    } catch (error) {
      return { ASSET: 0, LIABILITY: 0, EQUITY: 0, REVENUE: 0, EXPENSE: 0 };
    }
  },

  getAlerts: async () => {
    try {
      const response = await api.get('/accounting/alerts');
      return response.data;
    } catch (error) {
      return { alerts: [] };
    }
  },

  // ==================== CHART OF ACCOUNTS ====================
  getChartOfAccounts: async () => {
    try {
      const response = await api.get('/accounting/chart-of-accounts');
      return response.data;
    } catch (error) {
      console.error('Error fetching chart of accounts:', error);
      return {
        chart_of_accounts: {
          ASSET: [], LIABILITY: [], EQUITY: [], REVENUE: [], EXPENSE: [],
        },
        total_accounts: 0,
        _fallback: true,
      };
    }
  },

  getChartOfAccountsGrouped: async () => {
    try {
      const response = await api.get('/accounting/chart-of-accounts');
      return response.data;
    } catch (error) {
      return { chart_of_accounts: {}, total_accounts: 0, _fallback: true };
    }
  },

  // Flat array of active accounts — used by the journal entry form dropdowns
  getAccountsForJournal: async (params = {}) => {
    try {
      const response = await api.get('/accounting/accounts', {
        params: { ...params, isActive: true },
      });
      const data = response.data;
      if (Array.isArray(data)) return data;
      return data.accounts || [];
    } catch (error) {
      console.error('Error fetching accounts for journal:', error);
      return [];
    }
  },

  // ==================== JOURNAL ENTRIES ====================
  getJournalEntries: async (params = {}) => {
    const queryParams = new URLSearchParams();
    if (params.page) queryParams.append('page', params.page);
    if (params.perPage) queryParams.append('perPage', params.perPage);
    if (params.startDate) queryParams.append('start_date', params.startDate);
    if (params.endDate) queryParams.append('end_date', params.endDate);
    if (params.status) queryParams.append('status', params.status);
    if (params.search) queryParams.append('search', params.search);

    const response = await api.get(`/journal_entries?${queryParams.toString()}`);
    return response.data;
  },

  getJournalEntry: async (id) => {
    const response = await api.get(`/journal_entries/${id}`);
    return response.data;
  },

  createJournalEntry: async (data) => {
    const payload = {
      entry_date: data.entry_date,
      description: data.description,
      reference: data.reference || '',
      notes: data.notes || '',
      lines: (data.lines || []).map((line) => ({
        account_id: line.account_id,
        debit: parseFloat(line.debit) || 0,
        credit: parseFloat(line.credit) || 0,
        description: line.description || '',
      })),
      submit_for_approval: !!data.submit_for_approval,
    };
    const response = await api.post('/journal_entries', payload);
    return response.data;
  },

  updateJournalEntry: async (id, data) => {
    const payload = {
      entry_date: data.entry_date,
      description: data.description,
      reference: data.reference || '',
      notes: data.notes || '',
      lines: (data.lines || []).map((line) => ({
        account_id: line.account_id,
        debit: parseFloat(line.debit) || 0,
        credit: parseFloat(line.credit) || 0,
        description: line.description || '',
      })),
      // FIX #4: snake_case to match backend, and preserve explicit false
      submit_for_approval: !!data.submit_for_approval,
    };
    const response = await api.put(`/journal_entries/${id}`, payload);
    return response.data;
  },

  submitJournalEntry: async (id) => {
    // FIX #2: dedicated submit action (DRAFT -> PENDING)
    const response = await api.post(`/journal_entries/${id}/submit`);
    return response.data;
  },

  postJournalEntry: async (id) => {
    const response = await api.post(`/journal_entries/${id}/post`);
    return response.data;
  },

  voidJournalEntry: async (id, reason) => {
    const response = await api.post(`/journal_entries/${id}/void`, { reason });
    return response.data;
  },

  deleteJournalEntry: async (id) => {
    const response = await api.delete(`/journal_entries/${id}`);
    return response.data;
  },

  // FIX #1: unified endpoint prefix (/journal_entries, not /accounting/journal-entries)
  approveJournalEntry: async (id, comments = '') => {
    const response = await api.post(`/journal_entries/${id}/approve`, { comments });
    return response.data;
  },

  rejectJournalEntry: async (id, data = {}) => {
    const response = await api.post(`/journal_entries/${id}/reject`, data);
    return response.data;
  },

  // ==================== TAX ====================
  getTaxReport: async (year, type = 'summary') => {
    const response = await api.get('/accounting/tax-reports', { params: { year, type } });
    return response.data;
  },

  exportTaxReport: async (year, type = 'summary', format = 'csv') => {
    const response = await api.get('/accounting/tax-reports/export', {
      params: { year, type, format },
      responseType: 'blob',
    });
    return response;
  },

  // ==================== LEDGER / REPORTS ====================
  getLedger: async (accountId, startDate, endDate) => {
    const params = new URLSearchParams({ accountId, startDate, endDate });
    const response = await api.get(`/accounting/ledger?${params.toString()}`);
    return response.data;
  },

  getTrialBalance: async (asAt = null) => {
    const params = new URLSearchParams();
    if (asAt) params.append('asAt', asAt);
    const response = await api.get(`/accounting/trial-balance?${params.toString()}`);
    return response.data;
  },

  getIncomeStatement: async (startDate, endDate) => {
    const params = new URLSearchParams({ type: 'income', startDate, endDate });
    const response = await api.get(`/accounting/financial-statements?${params.toString()}`);
    return response.data;
  },

  getBalanceSheet: async (asAt) => {
    const params = new URLSearchParams({ type: 'balance', endDate: asAt });
    const response = await api.get(`/accounting/financial-statements?${params.toString()}`);
    return response.data;
  },

  getReceiptPaymentAccount: async (startDate, endDate) => {
    const params = new URLSearchParams({ type: 'receipt-payment', startDate, endDate });
    const response = await api.get(`/accounting/financial-statements?${params.toString()}`);
    return response.data;
  },

  getCashFlowStatement: async (startDate, endDate) => {
    const params = new URLSearchParams({ type: 'cashflow', startDate, endDate });
    const response = await api.get(`/accounting/financial-statements?${params.toString()}`);
    return response.data;
  },

  getFinancialStatementsWithBudget: async (startDate, endDate) => {
    const response = await api.get('/accounting/financial-statements-with-budget', {
      params: { startDate, endDate },
    });
    return response.data;
  },

  getBudgetVariance: async (params = {}) => {
    const response = await api.get('/treasurer/budget-variance', { params });
    return response.data;
  },

  exportBudgetVariance: async (params = {}, format = 'csv') => {
    const response = await api.get('/treasurer/budget-variance/export', {
      params: { ...params, format },
      responseType: 'blob',
    });
    return response;
  },

  exportIncomeStatement: async (startDate, endDate, format = 'csv') => {
    const response = await api.get('/accounting/financial-statements/export', {
      params: { type: 'income', startDate, endDate, format },
      responseType: 'blob',
    });
    return response;
  },

  exportBalanceSheet: async (asAt, format = 'csv') => {
    const response = await api.get('/accounting/export/balance-sheet', {
      params: { asAt, format },
      responseType: 'blob',
    });
    return response;
  },

  exportTrialBalance: async (asAt, format = 'csv') => {
    const response = await api.get('/accounting/export/trial-balance', {
      params: { asAt, format },
      responseType: 'blob',
    });
    return response;
  },

  exportReceiptPayment: async (startDate, endDate, format = 'csv') => {
    const response = await api.get('/accounting/financial-statements/export', {
      params: { type: 'receipt-payment', startDate, endDate, format },
      responseType: 'blob',
    });
    return response;
  },

  exportCashFlow: async (startDate, endDate, format = 'csv') => {
    const response = await api.get('/accounting/financial-statements/export', {
      params: { type: 'cashflow', startDate, endDate, format },
      responseType: 'blob',
    });
    return response;
  },

  // ==================== RECONCILIATION ====================
  getReconciliationAccounts: async (params = {}) => {
    const response = await api.get('/accounting/reconciliation/accounts', { params });
    return response.data;
  },

  getReconciliationData: async (params = {}) => {
    const response = await api.get('/accounting/reconciliation/data', { params });
    return response.data;
  },

  reconcileTransaction: async (transactionId, data = {}) => {
    const response = await api.post(
      `/accounting/reconciliation/transaction/${transactionId}/reconcile`,
      data
    );
    return response.data;
  },

  unreconcileTransaction: async (transactionId, data = {}) => {
    const response = await api.post(
      `/accounting/reconciliation/transaction/${transactionId}/unreconcile`,
      data
    );
    return response.data;
  },

  bulkReconcile: async (data = {}) => {
    const response = await api.post('/accounting/reconciliation/bulk-reconcile', data);
    return response.data;
  },

  createReconciliationAdjustment: async (data = {}) => {
    const response = await api.post('/accounting/reconciliation/adjustment', data);
    return response.data;
  },

  deleteReconciliationAdjustment: async (adjustmentId) => {
    const response = await api.delete(
      `/accounting/reconciliation/adjustment/${adjustmentId}`
    );
    return response.data;
  },

  completeReconciliation: async (data = {}) => {
    const response = await api.post('/accounting/reconciliation/complete', data);
    return response.data;
  },

  getReconciliationHistory: async (params = {}) => {
    try {
      const response = await api.get('/accounting/reconciliation/history', { params });
      return response.data;
    } catch (error) {
      return { history: [] };
    }
  },

  unlockReconciliation: async (data = {}) => {
    const response = await api.post('/accounting/reconciliation/unlock', data);
    return response.data;
  },

  // ==================== UTILITIES ====================
  getAccountTypes: () => [
    { id: 'ASSET', name: 'Asset' },
    { id: 'LIABILITY', name: 'Liability' },
    { id: 'EQUITY', name: 'Equity' },
    { id: 'REVENUE', name: 'Revenue' },
    { id: 'EXPENSE', name: 'Expense' },
  ],

  getCategoryBreakdown: async (period = 'month') => {
    try {
      const response = await api.get('/accounting/treasurer/category-breakdown', {
        params: { period },
      });
      return response.data;
    } catch (error) {
      return [];
    }
  },

  getFiscalYears: (startYear = 2020, endYear = new Date().getFullYear() + 1) => {
    const years = [];
    for (let year = startYear; year <= endYear; year++) years.push(year);
    return years;
  },

  formatCurrency: (amount) => {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount || 0);
  },

  formatDate: (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  },

  validateJournalEntry: (entry) => {
    const errors = [];
    if (!entry.date) errors.push('Date is required');
    if (!entry.description) errors.push('Description is required');
    if (!entry.entries || entry.entries.length === 0) {
      errors.push('At least one journal line is required');
    } else {
      let totalDebit = 0;
      let totalCredit = 0;
      entry.entries.forEach((line, index) => {
        if (!line.accountId) errors.push(`Line ${index + 1}: Account is required`);
        const debit = parseFloat(line.debit) || 0;
        const credit = parseFloat(line.credit) || 0;
        if (debit > 0 && credit > 0)
          errors.push(`Line ${index + 1}: Cannot have both debit and credit`);
        if (debit === 0 && credit === 0)
          errors.push(`Line ${index + 1}: Must have either debit or credit amount`);
        totalDebit += debit;
        totalCredit += credit;
      });
      if (Math.abs(totalDebit - totalCredit) > 0.01) {
        errors.push('Journal entry does not balance: Debits must equal Credits');
      }
    }
    return { isValid: errors.length === 0, errors };
  },
};

export default accountantService;