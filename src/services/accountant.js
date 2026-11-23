// src/services/accountant.js
import api from './api';

export const accountantService = {
  // ==================== FINANCIAL STATEMENTS ====================
  
  getTrialBalance: async (asAt = null) => {
    try {
      const params = new URLSearchParams();
      if (asAt) params.append('asAt', asAt);
      const response = await api.get(`/accounting/trial-balance?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching trial balance:', error);
      throw error;
    }
  },

  getIncomeStatement: async (startDate, endDate) => {
    try {
      const params = new URLSearchParams({
        startDate,
        endDate
      });
      const response = await api.get(`/accounting/income-statement?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching income statement:', error);
      throw error;
    }
  },

  getBalanceSheet: async (asAt) => {
    try {
      const params = new URLSearchParams({ asAt });
      const response = await api.get(`/accounting/balance-sheet?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching balance sheet:', error);
      throw error;
    }
  },

  getReceiptPaymentAccount: async (startDate, endDate) => {
    try {
      const params = new URLSearchParams({
        startDate,
        endDate
      });
      const response = await api.get(`/accounting/receipt-payment?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching receipt & payment account:', error);
      throw error;
    }
  },

  getCashFlowStatement: async (startDate, endDate) => {
    try {
      const params = new URLSearchParams({
        startDate,
        endDate
      });
      const response = await api.get(`/accounting/cash-flow?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching cash flow statement:', error);
      throw error;
    }
  },

  // ==================== PAYROLL REPORTS ====================
  
  getPayrollSummary: async (startDate, endDate) => {
    try {
      const params = new URLSearchParams({
        startDate,
        endDate
      });
      const response = await api.get(`/accounting/payroll-summary?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching payroll summary:', error);
      return {
        payroll_runs: [],
        total_employees: 0,
        total_gross: 0,
        total_deductions: 0,
        total_net: 0,
        total_tax: 0
      };
    }
  },

  getPayrollTaxReport: async (startDate, endDate) => {
    try {
      const params = new URLSearchParams({
        startDate,
        endDate
      });
      const response = await api.get(`/accounting/payroll-tax-report?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching payroll tax report:', error);
      return {
        total_paye: 0,
        total_ssnit: 0,
        total_provident_fund: 0,
        withholding_tax: 0,
        employee_tax_summary: []
      };
    }
  },

  // ==================== DASHBOARD ====================
  
  getDashboardStats: async () => {
    try {
      const response = await api.get('/accounting/dashboard-stats');
      return response.data;
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      return {
        totalIncome: 0,
        totalExpenses: 0,
        netIncome: 0,
        accountCounts: {},
        journalEntryStats: { posted: 0, draft: 0, pending: 0, void: 0 },
        recentEntries: 0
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

  getAccountBalances: async () => {
    try {
      const response = await api.get('/accounting/account-balances');
      return response.data;
    } catch (error) {
      console.error('Error fetching account balances:', error);
      return { ASSET: 0, LIABILITY: 0, EQUITY: 0, REVENUE: 0, EXPENSE: 0 };
    }
  },

  // ==================== ACCOUNTS ====================
  
  getAccounts: async (params = {}) => {
    try {
      const queryParams = new URLSearchParams();
      if (params.type) queryParams.append('type', params.type);
      if (params.search) queryParams.append('search', params.search);
      if (params.isActive !== undefined) queryParams.append('isActive', params.isActive);
      
      const response = await api.get(`/accounting/accounts?${queryParams.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching accounts:', error);
      throw error;
    }
  },

  getAccount: async (id) => {
    try {
      const response = await api.get(`/accounting/accounts/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching account:', error);
      throw error;
    }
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

  toggleAccountStatus: async (id, isActive) => {
    try {
      const response = await api.put(`/accounting/accounts/${id}/status`, { isActive });
      return response.data;
    } catch (error) {
      console.error('Error toggling account status:', error);
      throw error;
    }
  },

  // ==================== JOURNAL ENTRIES ====================
  
  getJournalEntries: async (params = {}) => {
    try {
      const queryParams = new URLSearchParams();
      if (params.page) queryParams.append('page', params.page);
      if (params.perPage) queryParams.append('perPage', params.perPage);
      if (params.startDate) queryParams.append('start_date', params.startDate);
      if (params.endDate) queryParams.append('end_date', params.endDate);
      if (params.status) queryParams.append('status', params.status);
      
      const response = await api.get(`/accounting/journal_entries?${queryParams.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching journal entries:', error);
      throw error;
    }
  },

  getJournalEntry: async (id) => {
    try {
      const response = await api.get(`/accounting/journal_entries/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching journal entry:', error);
      throw error;
    }
  },

  createJournalEntry: async (data) => {
    try {
      const response = await api.post('/accounting/journal_entries', data);
      return response.data;
    } catch (error) {
      console.error('Error creating journal entry:', error);
      throw error;
    }
  },

  updateJournalEntry: async (id, data) => {
    try {
      const response = await api.put(`/accounting/journal_entries/${id}`, data);
      return response.data;
    } catch (error) {
      console.error('Error updating journal entry:', error);
      throw error;
    }
  },

  postJournalEntry: async (id) => {
    try {
      const response = await api.post(`/accounting/journal_entries/${id}/post`);
      return response.data;
    } catch (error) {
      console.error('Error posting journal entry:', error);
      throw error;
    }
  },

  voidJournalEntry: async (id, reason) => {
    try {
      const response = await api.post(`/accounting/journal_entries/${id}/void`, { reason });
      return response.data;
    } catch (error) {
      console.error('Error voiding journal entry:', error);
      throw error;
    }
  },

  deleteJournalEntry: async (id) => {
    try {
      const response = await api.delete(`/accounting/journal_entries/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting journal entry:', error);
      throw error;
    }
  },

  // ==================== LEDGER ====================
  
  getLedger: async (accountId, startDate, endDate) => {
    try {
      const params = new URLSearchParams({
        accountId,
        startDate,
        endDate
      });
      const response = await api.get(`/accounting/ledger?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching ledger:', error);
      throw error;
    }
  },

  // ==================== EXPORT ====================
  
  exportToCSV: (data, filename) => {
    try {
      let csvContent = '';
      
      if (Array.isArray(data)) {
        const headers = Object.keys(data[0] || {});
        csvContent += headers.join(',') + '\n';
        
        data.forEach(row => {
          const values = headers.map(header => {
            const value = row[header];
            return typeof value === 'string' && value.includes(',') ? `"${value}"` : value;
          });
          csvContent += values.join(',') + '\n';
        });
      } else if (data && typeof data === 'object') {
        csvContent = JSON.stringify(data, null, 2);
      }
      
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      return true;
    } catch (error) {
      console.error('Error exporting to CSV:', error);
      return false;
    }
  },

  // ==================== UTILITY ====================
  
  getAccountTypes: () => {
    return [
      { id: 'ASSET', name: 'Asset' },
      { id: 'LIABILITY', name: 'Liability' },
      { id: 'EQUITY', name: 'Equity' },
      { id: 'REVENUE', name: 'Revenue' },
      { id: 'EXPENSE', name: 'Expense' },
    ];
  },

  getFiscalYears: (startYear = 2020, endYear = new Date().getFullYear() + 1) => {
    const years = [];
    for (let year = startYear; year <= endYear; year++) {
      years.push(year);
    }
    return years;
  },

  formatCurrency: (amount) => {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount || 0);
  },

  formatDate: (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  },

  validateJournalEntry: (entry) => {
    const errors = [];
    
    if (!entry.date) errors.push('Date is required');
    if (!entry.description) errors.push('Description is required');
    
    if (!entry.lines || entry.lines.length === 0) {
      errors.push('At least one journal line is required');
    } else {
      let totalDebit = 0;
      let totalCredit = 0;
      
      entry.lines.forEach((line, index) => {
        if (!line.account_id) errors.push(`Line ${index + 1}: Account is required`);
        
        const debit = parseFloat(line.debit) || 0;
        const credit = parseFloat(line.credit) || 0;
        
        if (debit > 0 && credit > 0) errors.push(`Line ${index + 1}: Cannot have both debit and credit`);
        if (debit === 0 && credit === 0) errors.push(`Line ${index + 1}: Must have either debit or credit amount`);
        
        totalDebit += debit;
        totalCredit += credit;
      });
      
      if (Math.abs(totalDebit - totalCredit) > 0.01) {
        errors.push('Journal entry does not balance: Debits must equal Credits');
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }
};

export default accountantService;