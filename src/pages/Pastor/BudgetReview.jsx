// pages/Pastor/BudgetReview.jsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  XCircleIcon,
  CurrencyDollarIcon,
  CalendarIcon,
  BuildingOfficeIcon,
  UserIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  ClockIcon,
} from '@heroicons/react/24/outline';
import { budgetService } from '../../services/budgets';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatCurrency, formatDate } from '../../utils/formatters';
import toast from 'react-hot-toast';

const BudgetReview = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [budget, setBudget] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [approvedAmount, setApprovedAmount] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const data = await budgetService.getBudgetForReview(id);
        if (!cancelled) {
          setBudget(data);
          setApprovedAmount(String(data.amount || ''));
        }
      } catch (err) {
        console.error('Failed to load budget:', err);
        if (!cancelled) {
          toast.error(err.response?.data?.error || 'Failed to load budget');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  const handleApprove = async () => {
    const amount = approvedAmount ? parseFloat(approvedAmount) : null;
    if (amount !== null && (isNaN(amount) || amount < 0)) {
      return toast.error('Approved amount must be a positive number');
    }
    if (!window.confirm(
      `Approve this budget for ${amount ? formatCurrency(amount) : formatCurrency(budget.amount)}?`
    )) return;

    try {
      setProcessing(true);
      await budgetService.approveBudget(id, amount);
      toast.success('Budget approved');
      navigate('/pastor/budget-approvals');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to approve budget');
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      return toast.error('Please provide a reason for rejection');
    }
    try {
      setProcessing(true);
      await budgetService.rejectBudget(id, rejectReason.trim());
      toast.success('Budget rejected');
      navigate('/pastor/budget-approvals');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to reject budget');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen />;

  if (!budget) {
    return (
      <div className="max-w-2xl mx-auto mt-10 bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
        <ExclamationTriangleIcon className="h-12 w-12 text-red-500 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-gray-900 mb-2">Budget not found</h2>
        <button
          onClick={() => navigate('/pastor/budget-approvals')}
          className="mt-4 px-4 py-2 bg-[rgb(31,178,86)] text-white rounded-lg hover:bg-[rgb(25,142,69)]"
        >
          Back to pending budgets
        </button>
      </div>
    );
  }

  const isPending = budget.status === 'PENDING';
  const monthly = budget.monthly || {};
  const monthlyKeys = ['january','february','march','april','may','june',
                       'july','august','september','october','november','december'];

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => navigate('/pastor/budget-approvals')}
          className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Back
        </button>
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
          budget.status === 'PENDING'   ? 'bg-yellow-100 text-yellow-800' :
          budget.status === 'APPROVED'  ? 'bg-green-100 text-green-800' :
          budget.status === 'REJECTED'  ? 'bg-red-100 text-red-800' :
                                          'bg-gray-100 text-gray-800'
        }`}>
          {budget.status}
        </span>
      </div>

      {/* Main card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
      >
        <div className="p-6 border-b border-gray-100">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">{budget.name}</h1>
          <p className="text-sm text-gray-500">{budget.description || 'No description'}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 p-6 border-b border-gray-100">
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1 flex items-center gap-1">
              <CurrencyDollarIcon className="h-3 w-3" /> Amount
            </p>
            <p className="text-lg font-semibold text-gray-900">
              {formatCurrency(budget.amount)}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1 flex items-center gap-1">
              <BuildingOfficeIcon className="h-3 w-3" /> Department
            </p>
            <p className="text-sm font-medium text-gray-900">
              {budget.department || '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1 flex items-center gap-1">
              <CalendarIcon className="h-3 w-3" /> Fiscal Year
            </p>
            <p className="text-sm font-medium text-gray-900">
              FY {budget.fiscal_year || '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1 flex items-center gap-1">
              <ClockIcon className="h-3 w-3" /> Priority
            </p>
            <p className={`text-sm font-medium ${
              budget.priority === 'HIGH' ? 'text-red-600' : 'text-gray-900'
            }`}>
              {budget.priority || 'MEDIUM'}
            </p>
          </div>
        </div>

        {budget.justification && (
          <div className="p-6 border-b border-gray-100">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">
              Justification
            </p>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">
              {budget.justification}
            </p>
          </div>
        )}

        {/* Monthly breakdown */}
        {monthlyKeys.some(k => monthly[k]) && (
          <div className="p-6 border-b border-gray-100">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-3">
              Monthly Breakdown
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {monthlyKeys.map(key => (
                <div key={key} className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500 capitalize">{key}</p>
                  <p className="text-sm font-medium text-gray-900">
                    {formatCurrency(monthly[key] || 0)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 p-6 border-b border-gray-100">
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1 flex items-center gap-1">
              <UserIcon className="h-3 w-3" /> Submitted by
            </p>
            <p className="text-sm text-gray-900">
              {budget.submitted_by_name || budget.created_by_name || '—'}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {budget.submitted_at ? formatDate(budget.submitted_at) : ''}
            </p>
          </div>
          {budget.approved_at && (
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">
                Approved
              </p>
              <p className="text-sm text-gray-900">
                {budget.approved_by_name || '—'}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {formatDate(budget.approved_at)}
              </p>
            </div>
          )}
          {budget.rejected_at && (
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">
                Rejected
              </p>
              <p className="text-sm text-gray-900">
                {formatDate(budget.rejected_at)}
              </p>
              <p className="text-xs text-red-600 mt-1">
                {budget.rejection_reason}
              </p>
            </div>
          )}
        </div>

        {/* Actions (only when pending) */}
        {isPending && (
          <div className="p-6 bg-gray-50">
            {!showRejectForm ? (
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center sm:justify-end">
                <div className="flex-1 sm:max-w-xs">
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Approved amount (optional — leave blank to approve full amount)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={approvedAmount}
                    onChange={(e) => setApprovedAmount(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[rgb(31,178,86)] focus:border-transparent"
                  />
                </div>
                <button
                  onClick={() => setShowRejectForm(true)}
                  disabled={processing}
                  className="px-4 py-2 bg-white border border-red-300 text-red-700 rounded-lg hover:bg-red-50 disabled:opacity-50 inline-flex items-center gap-2"
                >
                  <XCircleIcon className="h-4 w-4" />
                  Reject
                </button>
                <button
                  onClick={handleApprove}
                  disabled={processing}
                  className="px-5 py-2 bg-[rgb(31,178,86)] text-white rounded-lg hover:bg-[rgb(25,142,69)] disabled:opacity-50 inline-flex items-center gap-2"
                >
                  <CheckCircleIcon className="h-4 w-4" />
                  {processing ? 'Processing...' : 'Approve'}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Reason for rejection <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                    placeholder="Please explain why this budget is being rejected..."
                  />
                </div>
                <div className="flex gap-2 justify-end">
                  <button
                    onClick={() => { setShowRejectForm(false); setRejectReason(''); }}
                    disabled={processing}
                    className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleReject}
                    disabled={processing || !rejectReason.trim()}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 inline-flex items-center gap-2"
                  >
                    <XCircleIcon className="h-4 w-4" />
                    {processing ? 'Processing...' : 'Confirm rejection'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default BudgetReview;