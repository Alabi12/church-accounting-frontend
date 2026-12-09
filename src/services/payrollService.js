// src/services/payrollService.js
import api from './api';

// Helper — normalise rejection payloads from different callers
const normaliseRejectPayload = (data) => {
  if (!data) return { comments: '' };
  if (typeof data === 'string') return { comments: data };
  if (data.comments !== undefined) return data;
  return { comments: data.reason ?? '' };
};

export const payrollService = {
  // ==================== EMPLOYEE MANAGEMENT ====================

  getEmployees: async (params = {}) => {
    const res = await api.get('/payroll/employees', { params });
    return res.data;
  },

  getEmployee: async (id) => {
    const res = await api.get(`/payroll/employees/${id}`);
    return res.data;
  },

  createEmployee: async (data) => {
    const res = await api.post('/payroll/employees', data);
    return res.data;
  },

  updateEmployee: async (id, data) => {
    const res = await api.put(`/payroll/employees/${id}`, data);
    return res.data;
  },

  deleteEmployee: async (id) => {
    const res = await api.delete(`/payroll/employees/${id}`);
    return res.data;
  },

  // ==================== PAYROLL CALCULATION ====================

  calculatePayroll: async (params) => {
    const res = await api.post('/payroll/calculate', params);
    return res.data;
  },

  getPayrollSummary: async (params) => {
    const res = await api.get('/payroll/summary', { params });
    return res.data;
  },

  // ==================== PAYROLL RUNS ====================

  getPayrollRuns: async (params = {}) => {
    const res = await api.get('/payroll/runs', { params });
    return res.data;
  },

  getPayrollRun: async (id) => {
    const res = await api.get(`/payroll/runs/${id}`);
    return res.data;
  },

  createPayrollRun: async (data) => {
    const res = await api.post('/payroll/runs', data);
    return res.data;
  },

  submitPayrollRun: async (id) => {
    const res = await api.post(`/payroll/runs/${id}/submit`);
    return res.data;
  },

  /**
   * Approve a payroll run AND post it to the ledger.
   *
   * The backend's /approve endpoint only flips status SUBMITTED → APPROVED.
   * The /post-journal endpoint is what creates the JournalEntry + JournalLines
   * and updates account balances.
   *
   * We chain them here so a single "Approve" click fully processes payroll.
   * If posting fails, approval still succeeds and the response carries
   * `posted: false` + `post_error` so the UI can prompt a retry.
   */
  approvePayrollRun: async (id, comments = '') => {
    // Step 1: approve (SUBMITTED → APPROVED)
    const approveRes = await api.post(`/payroll/runs/${id}/approve`, { comments });

    // Step 2: immediately post to ledger
    try {
      const postRes = await api.post(`/payroll/runs/${id}/post-journal`);
      return {
        ...approveRes.data,
        posted: true,
        journal_entry: postRes.data?.journal_entry,
        run: postRes.data?.run ?? approveRes.data?.run,
      };
    } catch (postError) {
      console.error('Payroll approved but ledger posting failed:', postError);
      return {
        ...approveRes.data,
        posted: false,
        post_error:
          postError.response?.data?.error ||
          'Approved, but ledger posting failed. Retry from the run detail page.',
      };
    }
  },

  rejectPayrollRun: async (id, data) => {
    // Accepts { reason } OR { comments } OR a plain string
    const res = await api.post(
      `/payroll/runs/${id}/reject`,
      normaliseRejectPayload(data)
    );
    return res.data;
  },

  /**
   * Post payroll to ledger.
   *
   * Previously this called /process (which is a no-op on the backend).
   * Now it calls /post-journal directly, which does the real work:
   *   - creates a balanced JournalEntry
   *   - adds JournalLines for salary, SSNIT, PAYE, net pay
   *   - updates account.current_balance
   *   - sets payroll_run.status = 'PROCESSED'
   */
  processPayrollRun: async (id) => {
    const res = await api.post(`/payroll/runs/${id}/post-journal`);
    return res.data;
  },

  /**
   * Explicit post-to-journal (same as processPayrollRun, kept for API clarity
   * and used by any UI that calls it directly).
   */
  postPayrollJournal: async (id) => {
    const res = await api.post(`/payroll/runs/${id}/post-journal`);
    return res.data;
  },

  /**
   * Convenience: approve + post in one call. Same as approvePayrollRun()
   * but throws on posting failure so the caller can surface the error.
   */
  finalizePayrollRun: async (id, comments = '') => {
    const approveRes = await api.post(`/payroll/runs/${id}/approve`, { comments });
    const postRes = await api.post(`/payroll/runs/${id}/post-journal`);
    return {
      ...approveRes.data,
      posted: true,
      journal_entry: postRes.data?.journal_entry,
      run: postRes.data?.run ?? approveRes.data?.run,
    };
  },

  // ==================== PAYSLIP METHODS ====================

  getPayslips: async (params = {}) => {
    const res = await api.get('/payroll/payslips', { params });
    return res.data;
  },

  getPayrollRunPayslips: async (runId) => {
    const res = await api.get(`/payroll/runs/${runId}/payslips`);
    return res.data;
  },

  getPayslip: async (payslipId) => {
    const res = await api.get(`/payroll/payslips/${payslipId}`);
    return res.data;
  },

  generatePayslips: async (runId) => {
    const res = await api.post(`/payroll/runs/${runId}/generate-payslips`);
    return res.data;
  },

  downloadPayslip: async (payslipId) => {
    return api.get(`/payroll/payslips/${payslipId}/download`, {
      responseType: 'blob',
    });
  },

  emailPayslip: async (payslipId) => {
    const res = await api.post(`/payroll/payslips/${payslipId}/email`);
    return res.data;
  },

  bulkEmailPayslips: async (runId, employeeIds = []) => {
    const res = await api.post(`/payroll/runs/${runId}/email-payslips`, {
      employee_ids: employeeIds,
    });
    return res.data;
  },

  markPayslipViewed: async (payslipId) => {
    const res = await api.post(`/payroll/payslips/${payslipId}/view`);
    return res.data;
  },

  signPayslip: async (payslipId, signatureData) => {
    const res = await api.post(
      `/payroll/payslips/${payslipId}/sign`,
      signatureData
    );
    return res.data;
  },

  // ==================== REPORTS ====================

  exportPayrollReport: async (params, format = 'csv') => {
    return api.get('/payroll/reports/export', {
      params: { ...params, format },
      responseType: 'blob',
    });
  },

  // ==================== DASHBOARD ====================

  getPayrollDashboard: async () => {
    const res = await api.get('/payroll/dashboard');
    return res.data;
  },

  // ==================== TAX TABLES ====================

  getTaxTables: async (year) => {
    const res = await api.get('/payroll/tax-tables', { params: { year } });
    return res.data;
  },

  // ==================== DEPARTMENTS ====================

  getDepartments: async () => {
    const res = await api.get('/payroll/departments');
    return res.data;
  },

  // ==================== HELPERS ====================

  formatCurrency: (amount) =>
    new Intl.NumberFormat('en-GH', {
      style: 'currency',
      currency: 'GHS',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount || 0),

  formatDate: (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  },

  getStatusColor: (status) => {
    const colors = {
      draft: 'bg-gray-100 text-gray-800',
      pending: 'bg-yellow-100 text-yellow-800',
      submitted: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-green-100 text-green-800',
      processed: 'bg-purple-100 text-purple-800',
      posted: 'bg-purple-100 text-purple-800',
      rejected: 'bg-red-100 text-red-800',
      void: 'bg-gray-100 text-gray-800',
      active: 'bg-green-100 text-green-800',
      inactive: 'bg-gray-100 text-gray-800',
      suspended: 'bg-red-100 text-red-800',
    };
    return colors[status?.toLowerCase()] || 'bg-gray-100 text-gray-800';
  },

  getStatusBadge: (status) => {
    const statusMap = {
      draft: { color: 'bg-gray-100 text-gray-800', label: 'Draft' },
      pending: { color: 'bg-yellow-100 text-yellow-800', label: 'Pending' },
      submitted: { color: 'bg-yellow-100 text-yellow-800', label: 'Submitted' },
      approved: { color: 'bg-green-100 text-green-800', label: 'Approved' },
      processed: { color: 'bg-purple-100 text-purple-800', label: 'Processed' },
      posted: { color: 'bg-purple-100 text-purple-800', label: 'Posted' },
      rejected: { color: 'bg-red-100 text-red-800', label: 'Rejected' },
      void: { color: 'bg-gray-100 text-gray-800', label: 'Void' },
    };
    const s = statusMap[status?.toLowerCase()] || statusMap.draft;
    return { color: s.color, label: s.label };
  },

  getEmploymentTypeLabel: (type) =>
    ({
      FULL_TIME: 'Full Time',
      PART_TIME: 'Part Time',
      CONTRACTOR: 'Contractor',
      CASUAL: 'Casual',
    }[type] || type),

  getPayFrequencyLabel: (frequency) =>
    ({
      monthly: 'Monthly',
      'bi-weekly': 'Bi-Weekly',
      weekly: 'Weekly',
    }[frequency] || frequency),

  getPayTypeLabel: (type) =>
    ({ salary: 'Salary', hourly: 'Hourly' }[type] || type),
};

export default payrollService;