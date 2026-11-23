// src/pages/Accountant/ChartOfAccounts.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  ArrowPathIcon,
  MagnifyingGlassIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CheckCircleIcon,
  XCircleIcon,
  BanknotesIcon,
  CurrencyDollarIcon,
  ScaleIcon,
  BriefcaseIcon,
  BuildingOfficeIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import { accountantService } from '../../services/accountant';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatCurrency } from '../../utils/formatters';
import toast from 'react-hot-toast';

const ACCOUNT_TYPES = ['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE'];

const typeMeta = {
  ASSET:     { icon: BanknotesIcon,      color: 'text-blue-600',   bg: 'bg-blue-50',   border: 'border-blue-200' },
  LIABILITY: { icon: BriefcaseIcon,      color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-200' },
  EQUITY:    { icon: ScaleIcon,          color: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-200' },
  REVENUE:   { icon: CurrencyDollarIcon, color: 'text-green-600',  bg: 'bg-green-50',  border: 'border-green-200' },
  EXPENSE:   { icon: CurrencyDollarIcon, color: 'text-red-600',    bg: 'bg-red-50',    border: 'border-red-200' },
};

// ────────────────────────────────────────────────────────────
// Account form modal (create + edit)
// ────────────────────────────────────────────────────────────
const AccountFormModal = ({ account, existingAccounts, onClose, onSaved }) => {
  const isEdit = !!account;

  const [form, setForm] = useState({
    account_code: account?.account_code || '',
    name: account?.name || '',
    account_type: account?.account_type || 'ASSET',
    category: account?.category || '',
    normal_balance:
      account?.normal_balance ||
      (account?.account_type === 'ASSET' || account?.account_type === 'EXPENSE'
        ? 'debit'
        : 'credit'),
    opening_balance: account?.opening_balance ?? 0,
    description: account?.description || '',
    is_active: account?.is_active ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  // Auto-derive normal_balance from account_type for new accounts
  useEffect(() => {
    if (!isEdit) {
      setForm((f) => ({
        ...f,
        normal_balance:
          f.account_type === 'ASSET' || f.account_type === 'EXPENSE'
            ? 'debit'
            : 'credit',
      }));
    }
  }, [form.account_type, isEdit]);

  const validate = () => {
    const e = {};

    const code = form.account_code.trim();
    if (!code) {
      e.account_code = 'Code is required';
    } else if (!/^[0-9A-Z][0-9A-Z\-]{1,19}$/i.test(code)) {
      e.account_code = 'Use 2–20 alphanumeric characters (or dashes)';
    } else {
      const conflict = existingAccounts.some(
        (a) => a.account_code === code && a.id !== account?.id
      );
      if (conflict) e.account_code = `Code "${code}" is already used`;
    }

    if (!form.name.trim()) e.name = 'Name is required';

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const payload = {
        account_code: form.account_code.trim(),
        name: form.name.trim(),
        account_type: form.account_type,
        category: form.category.trim() || null,
        normal_balance: form.normal_balance,
        description: form.description.trim() || null,
        is_active: form.is_active,
      };
      if (!isEdit) {
        payload.opening_balance = parseFloat(form.opening_balance) || 0;
      }

      if (isEdit) {
        await accountantService.updateAccount(account.id, payload);
        toast.success('Account updated');
      } else {
        await accountantService.createAccount(payload);
        toast.success('Account created');
      }
      onSaved();
      onClose();
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Failed to save account';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-500/75 flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto"
      >
        <h2 className="text-lg font-semibold mb-4">
          {isEdit ? 'Edit Account' : 'New Account'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">
                Code <span className="text-red-500">*</span>
              </label>
              <input
                value={form.account_code}
                onChange={(e) =>
                  setForm((f) => ({ ...f, account_code: e.target.value }))
                }
                placeholder="e.g. 1000"
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[rgb(31,178,86)] focus:border-transparent ${
                  errors.account_code ? 'border-red-400' : 'border-gray-300'
                }`}
              />
              {errors.account_code && (
                <p className="text-xs text-red-600 mt-1">{errors.account_code}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Type <span className="text-red-500">*</span>
              </label>
              <select
                value={form.account_type}
                onChange={(e) =>
                  setForm((f) => ({ ...f, account_type: e.target.value }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[rgb(31,178,86)] focus:border-transparent"
              >
                {ACCOUNT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Name <span className="text-red-500">*</span>
            </label>
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Tithes"
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[rgb(31,178,86)] focus:border-transparent ${
                errors.name ? 'border-red-400' : 'border-gray-300'
              }`}
            />
            {errors.name && (
              <p className="text-xs text-red-600 mt-1">{errors.name}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Category</label>
              <input
                value={form.category}
                onChange={(e) =>
                  setForm((f) => ({ ...f, category: e.target.value }))
                }
                placeholder="e.g. Current Assets"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[rgb(31,178,86)] focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                Normal Balance
              </label>
              <select
                value={form.normal_balance}
                onChange={(e) =>
                  setForm((f) => ({ ...f, normal_balance: e.target.value }))
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[rgb(31,178,86)] focus:border-transparent"
              >
                <option value="debit">Debit</option>
                <option value="credit">Credit</option>
              </select>
            </div>
          </div>

          {!isEdit && (
            <div>
              <label className="block text-sm font-medium mb-1">
                Opening Balance
              </label>
              <input
                type="number"
                step="0.01"
                value={form.opening_balance}
                onChange={(e) =>
                  setForm((f) => ({ ...f, opening_balance: e.target.value }))
                }
                placeholder="0.00"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[rgb(31,178,86)] focus:border-transparent"
              />
              <p className="text-xs text-gray-500 mt-1">
                Defaults to 0. Can be changed later via a journal entry.
              </p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              value={form.description}
              onChange={(e) =>
                setForm((f) => ({ ...f, description: e.target.value }))
              }
              rows={2}
              placeholder="Optional notes about this account"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[rgb(31,178,86)] focus:border-transparent"
            />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) =>
                setForm((f) => ({ ...f, is_active: e.target.checked }))
              }
              className="h-4 w-4 text-[rgb(31,178,86)] rounded"
            />
            Active
          </label>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-[rgb(31,178,86)] text-white rounded-lg hover:bg-[rgb(25,142,69)] disabled:opacity-50"
            >
              {saving ? 'Saving…' : isEdit ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

// ────────────────────────────────────────────────────────────
// Delete confirmation modal
// ────────────────────────────────────────────────────────────
const DeleteConfirmModal = ({ account, onClose, onConfirm, deleting }) => (
  <div className="fixed inset-0 bg-gray-500/75 flex items-center justify-center z-50 p-4">
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white rounded-2xl w-full max-w-md p-6"
    >
      <div className="flex items-start gap-3 mb-4">
        <div className="p-2 bg-red-100 rounded-lg">
          <ExclamationTriangleIcon className="h-6 w-6 text-red-600" />
        </div>
        <div>
          <h2 className="text-lg font-semibold">Delete this account?</h2>
          <p className="text-sm text-gray-600 mt-1">
            <strong>
              {account.account_code} — {account.name}
            </strong>{' '}
            will be permanently deleted.
          </p>
          <p className="text-xs text-gray-500 mt-2">
            If this account has any journal entries, deletion will be blocked.
            Deactivate it instead to preserve history.
          </p>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <button
          onClick={onClose}
          disabled={deleting}
          className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          disabled={deleting}
          className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
        >
          {deleting ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </motion.div>
  </div>
);

// ────────────────────────────────────────────────────────────
// Main page
// ────────────────────────────────────────────────────────────
export default function ChartOfAccounts() {
  const [loading, setLoading] = useState(true);
  const [accounts, setAccounts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [expanded, setExpanded] = useState({
    ASSET: true,
    LIABILITY: true,
    EQUITY: true,
    REVENUE: true,
    EXPENSE: true,
  });

  const [showForm, setShowForm] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const loadAccounts = async () => {
    try {
      setLoading(true);
      const data = await accountantService.getAccounts({ perPage: 500 });
      // The backend returns a plain array (see get_accounts() in accounting_routes)
      const list = Array.isArray(data) ? data : data.accounts || [];
      setAccounts(list);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.error || 'Failed to load accounts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  // ── Derived data ─────────────────────────────────────────
  const grouped = useMemo(() => {
    const g = { ASSET: [], LIABILITY: [], EQUITY: [], REVENUE: [], EXPENSE: [] };
    const q = searchTerm.toLowerCase();

    accounts
      .filter(
        (a) =>
          !q ||
          a.name?.toLowerCase().includes(q) ||
          a.account_code?.toLowerCase().includes(q) ||
          a.category?.toLowerCase().includes(q)
      )
      .forEach((a) => {
        const t = a.account_type || 'ASSET';
        if (!g[t]) g[t] = [];
        g[t].push(a);
      });

    Object.values(g).forEach((arr) =>
      arr.sort((a, b) =>
        (a.account_code || '').localeCompare(b.account_code || '')
      )
    );
    return g;
  }, [accounts, searchTerm]);

  const counts = useMemo(
    () => ({
      total: accounts.length,
      active: accounts.filter((a) => a.is_active).length,
      inactive: accounts.filter((a) => !a.is_active).length,
      byType: ACCOUNT_TYPES.reduce((acc, t) => {
        acc[t] = accounts.filter((a) => a.account_type === t).length;
        return acc;
      }, {}),
    }),
    [accounts]
  );

  // ── Handlers ─────────────────────────────────────────────
  const openCreate = () => {
    setEditingAccount(null);
    setShowForm(true);
  };

  const openEdit = (account) => {
    setEditingAccount(account);
    setShowForm(true);
  };

  const handleToggle = async (account) => {
    setTogglingId(account.id);
    try {
      const newStatus = !account.is_active;
      await accountantService.toggleAccountStatus(account.id, newStatus);
      toast.success(
        `Account ${newStatus ? 'activated' : 'deactivated'}`
      );
      await loadAccounts();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to toggle status');
    } finally {
      setTogglingId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await accountantService.deleteAccount(deleteTarget.id);
      toast.success('Account deleted');
      setDeleteTarget(null);
      await loadAccounts();
    } catch (err) {
      const msg =
        err.response?.data?.error || 'Failed to delete account';
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen />;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Chart of Accounts</h1>
            <p className="text-sm text-gray-500 mt-1">
              {counts.total} accounts · {counts.active} active ·{' '}
              {counts.inactive} inactive
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={loadAccounts}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg bg-white hover:bg-gray-50 text-sm"
            >
              <ArrowPathIcon
                className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`}
              />
              Refresh
            </button>
            <button
              onClick={openCreate}
              className="inline-flex items-center px-4 py-2 bg-[rgb(31,178,86)] text-white rounded-lg hover:bg-[rgb(25,142,69)] text-sm"
            >
              <PlusIcon className="h-4 w-4 mr-2" />
              New Account
            </button>
          </div>
        </div>

        {/* Type summary cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
          {ACCOUNT_TYPES.map((t) => {
            const meta = typeMeta[t];
            const Icon = meta.icon;
            const isActive = filterType === t;
            return (
              <button
                key={t}
                onClick={() => setFilterType(isActive ? 'ALL' : t)}
                className={`p-4 rounded-xl border text-left transition ${
                  isActive
                    ? `${meta.bg} ${meta.border} ring-2 ring-offset-2 ring-[rgb(31,178,86)]`
                    : 'bg-white border-gray-200 hover:border-gray-300'
                }`}
              >
                <Icon className={`h-5 w-5 ${meta.color}`} />
                <p className="text-xs text-gray-500 mt-2">{t}</p>
                <p className="text-xl font-bold text-gray-900">
                  {counts.byType[t] || 0}
                </p>
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6">
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by code, name, or category…"
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[rgb(31,178,86)] focus:border-transparent"
            />
          </div>
        </div>

        {/* Account groups */}
        {accounts.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <BuildingOfficeIcon className="h-12 w-12 mx-auto text-gray-300 mb-3" />
            <h3 className="text-lg font-semibold text-gray-900 mb-1">
              No accounts yet
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              Create your first account to get started.
            </p>
            <button
              onClick={openCreate}
              className="inline-flex items-center px-4 py-2 bg-[rgb(31,178,86)] text-white rounded-lg"
            >
              <PlusIcon className="h-4 w-4 mr-2" />
              Create Account
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {ACCOUNT_TYPES.filter(
              (t) => filterType === 'ALL' || filterType === t
            ).map((t) => {
              const list = grouped[t] || [];
              if (list.length === 0) return null;
              const meta = typeMeta[t];
              const Icon = meta.icon;

              return (
                <div
                  key={t}
                  className="bg-white rounded-xl border border-gray-200 overflow-hidden"
                >
                  <button
                    onClick={() =>
                      setExpanded((e) => ({ ...e, [t]: !e[t] }))
                    }
                    className={`w-full flex items-center justify-between px-6 py-4 ${meta.bg}`}
                  >
                    <div className="flex items-center gap-3">
                      {expanded[t] ? (
                        <ChevronDownIcon className="h-5 w-5" />
                      ) : (
                        <ChevronRightIcon className="h-5 w-5" />
                      )}
                      <Icon className={`h-5 w-5 ${meta.color}`} />
                      <span className={`font-semibold ${meta.color}`}>
                        {t}
                      </span>
                      <span className="text-xs text-gray-500">
                        ({list.length})
                      </span>
                    </div>
                  </button>

                  {expanded[t] && (
                    <div className="overflow-x-auto">
                      <table className="min-w-full text-sm">
                        <thead className="bg-gray-50 border-t border-b">
                          <tr>
                            <th className="px-4 py-2 text-left">Code</th>
                            <th className="px-4 py-2 text-left">Name</th>
                            <th className="px-4 py-2 text-left">Category</th>
                            <th className="px-4 py-2 text-left">Normal</th>
                            <th className="px-4 py-2 text-right">Balance</th>
                            <th className="px-4 py-2 text-center">Status</th>
                            <th className="px-4 py-2 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {list.map((acc) => (
                            <tr key={acc.id} className="hover:bg-gray-50">
                              <td className="px-4 py-2 font-mono text-gray-700">
                                {acc.account_code}
                              </td>
                              <td className="px-4 py-2 font-medium text-gray-900">
                                {acc.name}
                              </td>
                              <td className="px-4 py-2 text-gray-500">
                                {acc.category || '—'}
                              </td>
                              <td className="px-4 py-2 text-gray-500 capitalize">
                                {acc.normal_balance || '—'}
                              </td>
                              <td className="px-4 py-2 text-right font-medium">
                                {formatCurrency(acc.current_balance || 0)}
                              </td>
                              <td className="px-4 py-2 text-center">
                                {acc.is_active ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-xs">
                                    <CheckCircleIcon className="h-3 w-3" />
                                    Active
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 text-xs">
                                    <XCircleIcon className="h-3 w-3" />
                                    Inactive
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-2 text-right">
                                <div className="flex justify-end gap-1">
                                  <button
                                    onClick={() => openEdit(acc)}
                                    className="p-1.5 hover:bg-gray-100 rounded"
                                    title="Edit"
                                  >
                                    <PencilIcon className="h-4 w-4 text-gray-500" />
                                  </button>
                                  <button
                                    onClick={() => handleToggle(acc)}
                                    disabled={togglingId === acc.id}
                                    className="p-1.5 hover:bg-gray-100 rounded disabled:opacity-50"
                                    title={
                                      acc.is_active ? 'Deactivate' : 'Activate'
                                    }
                                  >
                                    {togglingId === acc.id ? (
                                      <ArrowPathIcon className="h-4 w-4 text-gray-400 animate-spin" />
                                    ) : acc.is_active ? (
                                      <XCircleIcon className="h-4 w-4 text-orange-500" />
                                    ) : (
                                      <CheckCircleIcon className="h-4 w-4 text-green-500" />
                                    )}
                                  </button>
                                  <button
                                    onClick={() => setDeleteTarget(acc)}
                                    className="p-1.5 hover:bg-red-50 rounded"
                                    title="Delete"
                                  >
                                    <TrashIcon className="h-4 w-4 text-red-500" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit modal */}
      <AnimatePresence>
        {showForm && (
          <AccountFormModal
            account={editingAccount}
            existingAccounts={accounts}
            onClose={() => {
              setShowForm(false);
              setEditingAccount(null);
            }}
            onSaved={loadAccounts}
          />
        )}
      </AnimatePresence>

      {/* Delete confirmation */}
      <AnimatePresence>
        {deleteTarget && (
          <DeleteConfirmModal
            account={deleteTarget}
            onClose={() => setDeleteTarget(null)}
            onConfirm={confirmDelete}
            deleting={deleting}
          />
        )}
      </AnimatePresence>
    </div>
  );
}