// pages/Pastor/RejectedBudgets.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  XCircleIcon,
  ArrowPathIcon,
  EyeIcon,
  DocumentTextIcon,
} from '@heroicons/react/24/outline';
import { budgetService } from '../../services/budgets';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatCurrency, formatDate } from '../../utils/formatters';
import toast from 'react-hot-toast';

const RejectedBudgets = () => {
  const navigate = useNavigate();
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchRejected = async (showToast = false) => {
    try {
      if (showToast) setRefreshing(true);
      else setLoading(true);

      const data = await budgetService.getRejectedBudgets();

      const list =
        Array.isArray(data)           ? data :
        Array.isArray(data?.budgets)  ? data.budgets :
        [];

      setBudgets(list);
    } catch (err) {
      console.error('Failed to load rejected budgets:', err);
      toast.error(err.response?.data?.error || 'Failed to load rejected budgets');
      setBudgets([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchRejected(); }, []);

  if (loading) return <LoadingSpinner fullScreen />;

  return (
    <div className="max-w-6xl mx-auto py-8 px-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Rejected Budgets</h1>
          <p className="text-sm text-gray-500 mt-1">
            {budgets.length} rejected budget{budgets.length === 1 ? '' : 's'} — review reasons and history
          </p>
        </div>
        <button
          onClick={() => fetchRejected(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <ArrowPathIcon className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {budgets.length === 0 ? (
          <div className="p-16 text-center">
            <DocumentTextIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">No rejected budgets</p>
            <p className="text-sm text-gray-400 mt-1">
              When you reject a budget from the approval queue, it will appear here
            </p>
            <button
              onClick={() => navigate('/pastor/budget-approvals')}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-[rgb(31,178,86)] text-white rounded-lg text-sm hover:bg-[rgb(25,142,69)]"
            >
              Go to Budget Approvals
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Budget #</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Title</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Period</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Total</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rejected At</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Reason</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {budgets.map((budget, index) => (
                  <motion.tr
                    key={budget.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                    className="hover:bg-gray-50"
                  >
                    <td className="px-6 py-4 text-sm font-mono text-gray-900">
                      {budget.budget_number || budget.reference || `BDG-${budget.id}`}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {budget.title || budget.name || 'Budget'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {budget.period ||
                        budget.fiscal_year ||
                        (budget.start_date && budget.end_date
                          ? `${formatDate(budget.start_date)} – ${formatDate(budget.end_date)}`
                          : '-')}
                    </td>
                    <td className="px-6 py-4 text-sm text-right text-gray-900">
                      {formatCurrency(budget.total_amount || budget.total || budget.total_budget || 0)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {formatDate(budget.rejected_at || budget.reviewed_at || budget.updated_at)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate">
                      {budget.rejection_reason || budget.review_comments || '-'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2 items-center">
                        <span className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-red-100 text-red-700 rounded-full">
                          <XCircleIcon className="h-3 w-3" />
                          Rejected
                        </span>
                        <button
                          onClick={() => navigate(`/pastor/budgets/${budget.id}`)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"
                          title="View details"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default RejectedBudgets;