// src/components/expenses/ExpenseForm.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { motion } from 'framer-motion';
import {
  CalendarIcon,
  CurrencyDollarIcon,
  CreditCardIcon,
  DocumentTextIcon,
  HashtagIcon,
  PencilSquareIcon,
  TagIcon,
  BanknotesIcon,
  PhoneIcon,
  GlobeAltIcon,
  BuildingOfficeIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import { expenseService } from '../../services/expenses';

const schema = yup.object({
  date: yup.string().required('Date is required'),
  amount: yup
    .number()
    .typeError('Amount must be a number')
    .positive('Amount must be greater than 0')
    .required('Amount is required'),
  account_id: yup.string().required('Expense account is required'),
  payment_method: yup.string().required('Payment method is required'),
  vendor: yup.string().required('Vendor is required'),
  description: yup.string(),
  reference: yup.string(),
  notes: yup.string(),
});

// Map UI payment methods -> backend payment_method values
const paymentMethods = [
  { id: 'cash', name: 'Cash', icon: BanknotesIcon, bgColor: 'bg-emerald-50', textColor: 'text-emerald-600' },
  { id: 'cheque', name: 'Cheque', icon: DocumentTextIcon, bgColor: 'bg-blue-50', textColor: 'text-blue-600' },
  { id: 'bank_transfer', name: 'Bank Transfer', icon: CurrencyDollarIcon, bgColor: 'bg-indigo-50', textColor: 'text-indigo-600' },
  { id: 'credit_card', name: 'Credit Card', icon: CreditCardIcon, bgColor: 'bg-purple-50', textColor: 'text-purple-600' },
  { id: 'debit_card', name: 'Debit Card', icon: CreditCardIcon, bgColor: 'bg-pink-50', textColor: 'text-pink-600' },
  { id: 'mobile_money', name: 'Mobile Money', icon: PhoneIcon, bgColor: 'bg-orange-50', textColor: 'text-orange-600' },
  { id: 'online', name: 'Online', icon: GlobeAltIcon, bgColor: 'bg-cyan-50', textColor: 'text-cyan-600' },
];

const ExpenseForm = ({
  initialData,
  onSubmit,
  onCancel,
  isSubmitting,
}) => {
  const [expenseAccounts, setExpenseAccounts] = useState([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [accountsError, setAccountsError] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    trigger,
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: initialData || {
      date: new Date().toISOString().split('T')[0],
      payment_method: 'cash',
      account_id: '',
      amount: '',
      vendor: '',
      description: '',
      reference: '',
      notes: '',
    },
  });

  const watchAccountId = watch('account_id');
  const watchAmount = watch('amount');
  const watchPaymentMethod = watch('payment_method');

  // ---- Load real EXPENSE accounts ----
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoadingAccounts(true);
        setAccountsError(null);
        const accounts = await expenseService.getExpenseAccounts();
        if (!cancelled) setExpenseAccounts(accounts || []);
      } catch (err) {
        console.error('Failed to load expense accounts:', err);
        if (!cancelled) {
          setAccountsError(
            err.response?.data?.error || err.message || 'Failed to load expense accounts'
          );
        }
      } finally {
        if (!cancelled) setLoadingAccounts(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const fadeInUp = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.3 },
  };

  const selectedAccount = useMemo(
    () => expenseAccounts.find((a) => String(a.id) === String(watchAccountId)),
    [expenseAccounts, watchAccountId]
  );

  // Wrap submit to shape the payload exactly as expense_routes.create_expense expects
  const handleFormSubmit = (data) => {
    const payload = {
      account_id: parseInt(data.account_id, 10),
      amount: parseFloat(data.amount) || 0,
      description: data.description || data.vendor,
      category: data.category || undefined,
      payment_method: data.payment_method,
      reference: data.reference || undefined,
      date: data.date,
    };
    onSubmit?.(payload);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      {/* Expense Account */}
      <motion.div variants={fadeInUp} className="space-y-3">
        <label className="block text-sm font-medium text-gray-700">
          <span className="flex items-center">
            <TagIcon className="h-4 w-4 mr-1" />
            Expense Account <span className="text-red-500 ml-1">*</span>
          </span>
        </label>

        {loadingAccounts ? (
          <div className="p-4 rounded-xl border-2 border-gray-200 bg-gray-50 text-sm text-gray-500">
            Loading expense accounts…
          </div>
        ) : accountsError ? (
          <div className="p-4 rounded-xl border-2 border-red-200 bg-red-50 text-sm text-red-700 flex items-start gap-2">
            <ExclamationTriangleIcon className="h-5 w-5 flex-shrink-0 mt-0.5" />
            <div>
              <div className="font-medium">Could not load expense accounts</div>
              <div className="text-xs mt-1">{accountsError}</div>
            </div>
          </div>
        ) : expenseAccounts.length === 0 ? (
          <div className="p-4 rounded-xl border-2 border-amber-200 bg-amber-50 text-sm text-amber-800">
            No EXPENSE accounts found in the chart of accounts. Add one first.
          </div>
        ) : (
          <select
            {...register('account_id')}
            className={`
              w-full px-4 py-3 border-2 rounded-xl bg-white
              focus:outline-none focus:ring-2 focus:ring-offset-2
              transition-all duration-200
              ${errors.account_id
                ? 'border-red-300 focus:ring-red-500 focus:border-red-500'
                : 'border-gray-200 focus:ring-red-600 focus:border-red-600'
              }
            `}
          >
            <option value="">Select an expense account…</option>
            {expenseAccounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.account_code ? `${acc.account_code} — ` : ''}
                {acc.name}
              </option>
            ))}
          </select>
        )}

        {errors.account_id && (
          <p className="text-sm text-red-600 mt-1">{errors.account_id.message}</p>
        )}

        {selectedAccount && (
          <p className="text-xs text-gray-500">
            Posting to <span className="font-medium">{selectedAccount.name}</span>
            {selectedAccount.account_code ? ` (${selectedAccount.account_code})` : ''}
          </p>
        )}
      </motion.div>

      {/* Date + Amount */}
      <motion.div variants={fadeInUp} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            <CalendarIcon className="h-4 w-4 inline mr-1" />
            Date <span className="text-red-500">*</span>
          </label>
          <input
            type="date"
            {...register('date')}
            className={`
              w-full px-4 py-3 border-2 rounded-xl
              focus:outline-none focus:ring-2 focus:ring-offset-2
              transition-all duration-200
              ${errors.date
                ? 'border-red-300 focus:ring-red-500 focus:border-red-500'
                : 'border-gray-200 focus:ring-red-600 focus:border-red-600'
              }
            `}
          />
          {errors.date && <p className="text-sm text-red-600">{errors.date.message}</p>}
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            <CurrencyDollarIcon className="h-4 w-4 inline mr-1" />
            Amount (GHS) <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <span className="absolute left-4 top-3 text-gray-500 font-medium">GH₵</span>
            <input
              type="number"
              step="0.01"
              {...register('amount')}
              className={`
                w-full pl-16 pr-4 py-3 border-2 rounded-xl
                focus:outline-none focus:ring-2 focus:ring-offset-2
                transition-all duration-200
                ${errors.amount
                  ? 'border-red-300 focus:ring-red-500 focus:border-red-500'
                  : 'border-gray-200 focus:ring-red-600 focus:border-red-600'
                }
              `}
              placeholder="0.00"
            />
          </div>
          {errors.amount && <p className="text-sm text-red-600">{errors.amount.message}</p>}
          {watchAmount && (
            <p className="text-xs text-gray-500">
              Amount:{' '}
              {new Intl.NumberFormat('en-GH', { style: 'currency', currency: 'GHS' }).format(
                Number(watchAmount) || 0
              )}
            </p>
          )}
        </div>
      </motion.div>

      {/* Vendor */}
      <motion.div variants={fadeInUp} className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">
          <BuildingOfficeIcon className="h-4 w-4 inline mr-1" />
          Vendor <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          {...register('vendor')}
          className={`
            w-full px-4 py-3 border-2 rounded-xl
            focus:outline-none focus:ring-2 focus:ring-offset-2
            transition-all duration-200
            ${errors.vendor
              ? 'border-red-300 focus:ring-red-500 focus:border-red-500'
              : 'border-gray-200 focus:ring-red-600 focus:border-red-600'
            }
          `}
          placeholder="Enter vendor name"
        />
        {errors.vendor && <p className="text-sm text-red-600">{errors.vendor.message}</p>}
      </motion.div>

      {/* Payment Method */}
      <motion.div variants={fadeInUp} className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">
          <CreditCardIcon className="h-4 w-4 inline mr-1" />
          Payment Method <span className="text-red-500">*</span>
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {paymentMethods.map((method) => {
            const Icon = method.icon;
            const isSelected = watchPaymentMethod === method.id;
            return (
              <motion.button
                key={method.id}
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  setValue('payment_method', method.id);
                  trigger('payment_method');
                }}
                className={`
                  flex flex-col items-center p-4 rounded-xl border-2 transition-all duration-200
                  ${isSelected
                    ? `${method.bgColor} ${method.textColor} border-red-600`
                    : 'bg-white border-gray-200 hover:border-gray-300'
                  }
                `}
              >
                <Icon className="h-6 w-6 mb-2" />
                <span className="text-xs font-medium text-center">{method.name}</span>
              </motion.button>
            );
          })}
        </div>
        {errors.payment_method && (
          <p className="text-sm text-red-600 mt-1">{errors.payment_method.message}</p>
        )}
      </motion.div>

      {/* Description */}
      <motion.div variants={fadeInUp} className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">
          <DocumentTextIcon className="h-4 w-4 inline mr-1" />
          Description
        </label>
        <textarea
          {...register('description')}
          rows={3}
          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-all duration-200"
          placeholder="Enter a brief description of the expense..."
        />
      </motion.div>

      {/* Reference + Notes */}
      <motion.div variants={fadeInUp} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            <HashtagIcon className="h-4 w-4 inline mr-1" />
            Reference Number
          </label>
          <input
            type="text"
            {...register('reference')}
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-all duration-200"
            placeholder="Invoice #, PO #, Receipt #..."
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            <PencilSquareIcon className="h-4 w-4 inline mr-1" />
            Notes
          </label>
          <input
            type="text"
            {...register('notes')}
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-red-600 transition-all duration-200"
            placeholder="Additional notes..."
          />
        </div>
      </motion.div>

      {/* Footer */}
      <motion.div
        variants={fadeInUp}
        className="flex items-center justify-end space-x-4 pt-6 border-t border-gray-100"
      >
        <button
          type="button"
          onClick={onCancel}
          className="px-6 py-3 border-2 border-gray-200 rounded-xl text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-600 transition-all duration-200"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting || loadingAccounts || !!accountsError || expenseAccounts.length === 0}
          className="px-8 py-3 border-2 border-transparent rounded-xl shadow-lg text-sm font-medium text-white bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
        >
          {isSubmitting ? 'Saving...' : 'Save Expense'}
        </button>
      </motion.div>
    </form>
  );
};

export default ExpenseForm;