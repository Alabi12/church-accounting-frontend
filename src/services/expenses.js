// src/services/expenses.js
import api from './api';

export const expenseService = {
  // ------------------------------------------------------------------
  // Fetch real EXPENSE accounts from the chart of accounts.
  // Used by ExpenseForm to populate the account dropdown with real IDs.
  // ------------------------------------------------------------------
  getExpenseAccounts: async () => {
    try {
      // Try a dedicated endpoint first (if your backend has one)
      const res = await api.get('/accounts', { params: { type: 'EXPENSE' } });
      const raw = res.data?.accounts || res.data || [];
      return raw.filter(
        (a) => String(a.account_type || a.type || '').toUpperCase() === 'EXPENSE'
      );
    } catch (err) {
      // Fallback: pull all accounts and filter client-side
      const res = await api.get('/accounts');
      const raw = res.data?.accounts || res.data || [];
      return raw.filter(
        (a) => String(a.account_type || a.type || '').toUpperCase() === 'EXPENSE'
      );
    }
  },

  // ------------------------------------------------------------------
  // Record an expense (POST /expenses — matches expense_routes.create_expense)
  // ------------------------------------------------------------------
  recordExpense: async (payload) => {
    // payload: { account_id, amount, description, category?, payment_method?,
    //            reference?, date? }
    const res = await api.post('/expenses', payload);
    return res.data;
  },

  // ------------------------------------------------------------------
  // Existing methods (unchanged)
  // ------------------------------------------------------------------
  getExpenseAnalytics: async (params = {}) => {
    try {
      const today = new Date();
      let startDate, endDate;

      if (params.period === 'month') {
        startDate = new Date(today.getFullYear(), today.getMonth(), 1)
          .toISOString().split('T')[0];
        endDate = today.toISOString().split('T')[0];
      } else if (params.period === 'year') {
        startDate = new Date(today.getFullYear(), 0, 1)
          .toISOString().split('T')[0];
        endDate = today.toISOString().split('T')[0];
      } else {
        startDate = new Date(today.setDate(today.getDate() - 30))
          .toISOString().split('T')[0];
        endDate = new Date().toISOString().split('T')[0];
      }

      console.log('Fetching expense analytics with dates:', { startDate, endDate });

      const response = await api.get('/accounting/financial-statements', {
        params: { type: 'income', startDate, endDate },
      });

      const data = response.data;
      console.log('Expense analytics response:', data);

      return {
        byCategory: (data.expenses?.items || []).map((item) => ({
          category: item.name,
          total: item.amount,
          count: 1,
        })),
        total: data.expenses?.total || 0,
        comparison: [],
      };
    } catch (error) {
      console.error('Error fetching expense analytics:', error);
      return {
        byCategory: [
          { category: 'Utilities', total: 850, count: 4 },
          { category: 'Salaries', total: 3200, count: 3 },
          { category: 'Maintenance', total: 450, count: 2 },
          { category: 'Programs', total: 1200, count: 5 },
        ],
        total: 5700,
        comparison: [],
      };
    }
  },

  getRecentExpenses: async (limit = 10) => {
    try {
      const response = await api.get('/accounting/recent-entries', {
        params: { limit, type: 'expense' },
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching recent expenses:', error);
      return { entries: [] };
    }
  },
};

export default expenseService;