// pages/Pastor/ActiveBudgets.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircleIcon,
  ArrowPathIcon,
  CurrencyDollarIcon,
  CalendarIcon,
  BuildingOfficeIcon,
  EyeIcon,
  DocumentTextIcon,
} from '@heroicons/react/24/outline';
import { budgetService } from '../../services/budgets';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatCurrency, formatDate } from '../../utils/formatters';
import toast from 'react-hot-toast';

const ActiveBudgets = () => {
  const navigate = useNavigate();
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchActive = async (showToast = false) => {
    try {
      if (showToast) setRefreshing(true);
      else setLoading(true);
      const data = await budgetService.getApprovedBudgets();
      setBudgets(data.budgets || []);
    } catch (err) {
      console.error('Failed to load active budgets:', err);
      toast.error(err.response?.data?.error || 'Failed to load active budgets');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchActive(); }, []);

  if (loading) return <LoadingSpinner fullScreen />;

  return (
    <div className="max-w-6xl mx-auto py-8 px-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Active Budgets</h1>
          <p className="text-sm text-gray-500 mt-1">
            {budgets.length} approved budget{budgets.length === 1 ? '' : 's'} currently in effect
          </p>
        </div>
        <button
          onClick={() => fetchActive(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <ArrowPathIcon className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {budgets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <DocumentTextIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-gray-900 mb-1">No active budgets</h3>
          <p className="text-sm text-gray-500">Approved budgets will appear here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {budgets.map((b, idx) => (
            <motion.div
              key={b.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.02 }}
              className="bg-white rounded-xl border border-gray-100 p-5 hover:shadow-md transition-shadow"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <CheckCircleIcon className="h-4 w-4 text-green-600" />
                    <h3 className="text-base font-semibold text-gray-900">{b.name}</h3>
                  </div>
                  <p className="text-sm text-gray-500">{b.department || '—'}</p>
                  <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                      <CurrencyDollarIcon className="h-3 w-3" />
                      {formatCurrency(b.amount)}
                    </span>
                    <span className="flex items-center gap-1">
                      <CalendarIcon className="h-3 w-3" />
                      FY {b.fiscal_year || '—'}
                    </span>
                    {b.approved_at && (
                      <span className="flex items-center gap-1">
                        <BuildingOfficeIcon className="h-3 w-3" />
                        Approved {formatDate(b.approved_at)}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => navigate(`/pastor/budgets/${b.id}`)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-[rgb(31,178,86)] bg-green-50 rounded-lg hover:bg-green-100"
                >
                  <EyeIcon className="h-4 w-4" />
                  View
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ActiveBudgets;