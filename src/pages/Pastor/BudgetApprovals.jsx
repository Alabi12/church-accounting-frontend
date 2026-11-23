// pages/Treasurer/BudgetList.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  CurrencyDollarIcon,
  CalendarIcon,
  ArrowPathIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  DocumentTextIcon,
  PaperAirplaneIcon,
} from '@heroicons/react/24/outline';
import { budgetService } from '../../services/budgets';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatCurrency, formatDate } from '../../utils/formatters';
import toast from 'react-hot-toast';

const BudgetList = () => {
  const navigate = useNavigate();
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingId, setProcessingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    fiscalYear: new Date().getFullYear(),
    status: 'all',
  });

  const fetchBudgets = useCallback(async (showToast = false) => {
    try {
      if (showToast) setRefreshing(true);
      else setLoading(true);
      const params = { fiscalYear: filters.fiscalYear };
      if (filters.status !== 'all') params.status = filters.status;
      const data = await budgetService.getBudgets(params);
      setBudgets(data.budgets || []);
    } catch (err) {
      console.error('Failed to load budgets:', err);
      toast.error('Failed to load budgets');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filters]);

  useEffect(() => { fetchBudgets(); }, [fetchBudgets]);

  const handleSubmit = async (id) => {
    if (!window.confirm('Submit this budget for pastor approval?')) return;
    try {
      setProcessingId(id);
      await budgetService.submitBudgetForApproval(id);
      toast.success('Budget submitted for approval');
      fetchBudgets(false);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit budget');
    } finally {
      setProcessingId(null);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this draft budget?')) return;
    try {
      setProcessingId(id);
      await budgetService.deleteBudget(id);
      toast.success('Budget deleted');
      fetchBudgets(false);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete budget');
    } finally {
      setProcessingId(null);
    }
  };

  const getStatusBadge = (status) => {
    const map = {
      DRAFT:    { bg: 'bg-gray-100',   text: 'text-gray-700',   icon: ClockIcon },
      PENDING:  { bg: 'bg-yellow-100', text: 'text-yellow-800', icon: ClockIcon },
      APPROVED: { bg: 'bg-green-100',  text: 'text-green-800',  icon: CheckCircleIcon },
      REJECTED: { bg: 'bg-red-100',    text: 'text-red-800',    icon: XCircleIcon },
    };
    const s = map[status] || map.DRAFT;
    const Icon = s.icon;
    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${s.bg} ${s.text}`}>
        <Icon className="h-3 w-3" />
        {status}
      </span>
    );
  };

  const filtered = budgets.filter((b) => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    return (
      b.name?.toLowerCase().includes(q) ||
      b.department?.toLowerCase().includes(q) ||
      b.description?.toLowerCase().includes(q)
    );
  });

  if (loading) return <LoadingSpinner fullScreen />;

  return (
    <div className="max-w-6xl mx-auto py-8 px-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Budgets</h1>
          <p className="text-sm text-gray-500 mt-1">
            Create, edit, and submit budgets for approval
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => fetchBudgets(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <ArrowPathIcon className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() => navigate('/treasurer/budgets/create')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[rgb(31,178,86)] text-white rounded-lg hover:bg-[rgb(25,142,69)] text-sm font-medium"
          >
            <PlusIcon className="h-4 w-4" />
            New Budget
          </button>
        </div>
      </div>

      {/* Search + filters */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 mb-6 space-y-3">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search budgets..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[rgb(31,178,86)] focus:border-transparent text-sm"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50"
          >
            <FunnelIcon className="h-4 w-4" />
            {showFilters ? 'Hide filters' : 'Filters'}
          </button>
        </div>
        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-gray-100">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Fiscal Year</label>
              <select
                value={filters.fiscalYear}
                onChange={(e) => setFilters({ ...filters, fiscalYear: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
              >
                {[new Date().getFullYear() - 1, new Date().getFullYear(), new Date().getFullYear() + 1].map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
              <select
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
              >
                <option value="all">All</option>
                <option value="DRAFT">Draft</option>
                <option value="PENDING">Pending</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <DocumentTextIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-gray-900 mb-1">No budgets found</h3>
          <p className="text-sm text-gray-500 mb-4">
            {searchTerm || filters.status !== 'all'
              ? 'Try adjusting your filters or search.'
              : 'Create your first budget to get started.'}
          </p>
          <button
            onClick={() => navigate('/treasurer/budgets/create')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[rgb(31,178,86)] text-white rounded-lg hover:bg-[rgb(25,142,69)] text-sm font-medium"
          >
            <PlusIcon className="h-4 w-4" />
            Create Budget
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((b, idx) => (
            <motion.div
              key={b.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.02 }}
              className="bg-white rounded-xl border border-gray-100 p-5"
            >
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <h3 className="text-base font-semibold text-gray-900">{b.name}</h3>
                    {getStatusBadge(b.status)}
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
                    <span>
                      Created {b.created_at ? formatDate(b.created_at) : '—'}
                    </span>
                  </div>
                  {b.rejection_reason && (
                    <p className="mt-2 text-xs text-red-600">
                      Rejected: {b.rejection_reason}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => navigate(`/treasurer/budgets/${b.id}`)}
                    className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                    title="View"
                  >
                    <EyeIcon className="h-4 w-4" />
                  </button>
                  {b.status === 'DRAFT' && (
                    <>
                      <button
                        onClick={() => navigate(`/treasurer/budgets/edit/${b.id}`)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                        title="Edit"
                      >
                        <PencilIcon className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleSubmit(b.id)}
                        disabled={processingId === b.id}
                        className="p-2 text-[rgb(31,178,86)] hover:bg-green-50 rounded-lg disabled:opacity-50"
                        title="Submit for approval"
                      >
                        <PaperAirplaneIcon className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(b.id)}
                        disabled={processingId === b.id}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg disabled:opacity-50"
                        title="Delete"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default BudgetList;