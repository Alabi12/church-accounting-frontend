// pages/Admin/ChurchManagement.jsx
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BuildingOfficeIcon,
  PlusIcon,
  PencilIcon,
  TrashIcon,
  BanknotesIcon,
  CurrencyDollarIcon,
  XCircleIcon,
  MagnifyingGlassIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  UserGroupIcon,
  DocumentTextIcon,
  ChartBarIcon,
  CogIcon,
  SparklesIcon,
  EyeIcon,
} from '@heroicons/react/24/outline';
import { adminService } from '../../services/admin';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import LoadingSpinner from '../../components/common/LoadingSpinner';

// ─── Currency helper ──────────────────────────────────────
const formatCurrency = (amount) => {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: 'GHS',
      currencyDisplay: 'narrowSymbol',
      maximumFractionDigits: 2,
    }).format(Number(amount) || 0);
  } catch {
    return `GH₵ ${Number(amount || 0).toFixed(2)}`;
  }
};

const ChurchManagement = () => {
  const { user } = useAuth();

  const [churches, setChurches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [seedingId, setSeedingId] = useState(null);

  // Create/Edit church modal
  const [showForm, setShowForm] = useState(false);
  const [selectedChurch, setSelectedChurch] = useState(null);

  // Accounts preview
  const [showAccounts, setShowAccounts] = useState(false);
  const [accountsForChurch, setAccountsForChurch] = useState(null);
  const [accountsLoading, setAccountsLoading] = useState(false);

  // Bank / Petty cash modals
  const [showBankAccounts, setShowBankAccounts] = useState(false);
  const [showPettyCash, setShowPettyCash] = useState(false);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [pettyCashFunds, setPettyCashFunds] = useState([]);
  const [activeTab, setActiveTab] = useState('churches');

  // ─── Fetch churches ──────────────────────────────────────
  const fetchChurches = useCallback(async () => {
    try {
      setLoading(true);
      const response = await adminService.getChurches();
      const list = response.churches || response || [];
      setChurches(list);
    } catch (error) {
      console.error('Error fetching churches:', error);
      toast.error(error.response?.data?.error || 'Failed to load churches');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchChurches(); }, [fetchChurches]);

  // ─── Fetch church accounts (preview) ─────────────────────
  const openAccountsPreview = async (church) => {
    setSelectedChurch(church);
    setShowAccounts(true);
    setAccountsLoading(true);
    try {
      const data = await adminService.getChurchAccounts(church.id);
      setAccountsForChurch(data);
    } catch (error) {
      console.error(error);
      toast.error(error.response?.data?.error || 'Failed to load accounts');
      setAccountsForChurch({ accounts: [], total: 0 });
    } finally {
      setAccountsLoading(false);
    }
  };

  // ─── Seed chart of accounts for a church ─────────────────
  const handleSeedAccounts = async (church) => {
    const confirmed = window.confirm(
      `Seed the standard chart of accounts for "${church.name}"?\n\n` +
      `This is safe to run repeatedly — existing codes will be skipped.`
    );
    if (!confirmed) return;

    setSeedingId(church.id);
    try {
      const result = await adminService.seedChurchAccounts(church.id);
      if (result.created > 0) {
        toast.success(`Seeded ${result.created} accounts for ${church.name}`);
      } else {
        toast(`${church.name} already has ${result.existing || 0} accounts`);
      }
      fetchChurches();
      if (showAccounts && selectedChurch?.id === church.id) {
        openAccountsPreview(church);
      }
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to seed accounts');
    } finally {
      setSeedingId(null);
    }
  };

  // ─── Church CRUD ─────────────────────────────────────────
  const handleCreateChurch = async (formData) => {
    try {
      const result = await adminService.createChurch(formData);
      toast.success(
        `Church created${result.seeded_accounts ? ` with ${result.seeded_accounts} accounts` : ''}`
      );
      setShowForm(false);
      fetchChurches();
    } catch (error) {
      console.error('Error creating church:', error);
      toast.error(error.response?.data?.error || 'Failed to create church');
      throw error;
    }
  };

  const handleUpdateChurch = async (churchId, formData) => {
    try {
      await adminService.updateChurch(churchId, formData);
      toast.success('Church updated');
      setShowForm(false);
      setSelectedChurch(null);
      fetchChurches();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to update church');
      throw error;
    }
  };

  const handleDeleteChurch = async (churchId) => {
    if (!window.confirm('Delete this church and all associated data?')) return;
    try {
      await adminService.deleteChurch(churchId);
      toast.success('Church deleted');
      fetchChurches();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to delete church');
    }
  };

  // ─── Filtering ───────────────────────────────────────────
  const filteredChurches = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return churches;
    return churches.filter((c) =>
      c.name?.toLowerCase().includes(q) ||
      c.city?.toLowerCase().includes(q) ||
      c.email?.toLowerCase().includes(q)
    );
  }, [churches, searchTerm]);

  if (loading && !showForm && !selectedChurch) {
    return <LoadingSpinner fullScreen />;
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Church Management</h1>
          <p className="text-sm text-gray-600">
            Manage churches and their chart of accounts
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search churches…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-[rgb(31,178,86)] focus:border-[rgb(31,178,86)] w-64"
            />
          </div>
          <button
            onClick={fetchChurches}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg bg-white hover:bg-gray-50 text-sm"
          >
            <ArrowPathIcon className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() => { setSelectedChurch(null); setShowForm(true); }}
            className="px-4 py-2 bg-[rgb(31,178,86)] text-white rounded-lg hover:bg-[rgb(25,142,69)] flex items-center"
          >
            <PlusIcon className="h-5 w-5 mr-2" />
            Add Church
          </button>
        </div>
      </div>

      {/* Churches grid */}
      {filteredChurches.length === 0 ? (
        <div className="bg-gray-50 rounded-xl p-12 text-center">
          <BuildingOfficeIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Churches Found</h3>
          <p className="text-gray-500 mb-4">
            {searchTerm ? 'No churches match your search.' : 'Get started by creating your first church.'}
          </p>
          {!searchTerm && (
            <button
              onClick={() => setShowForm(true)}
              className="px-4 py-2 bg-[rgb(31,178,86)] text-white rounded-lg inline-flex items-center"
            >
              <PlusIcon className="h-5 w-5 mr-2" /> Add Church
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredChurches.map((church) => (
            <motion.div
              key={church.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow"
            >
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-[rgb(31,178,86)] bg-opacity-10 rounded-lg">
                      <BuildingOfficeIcon className="h-6 w-6 text-[rgb(31,178,86)]" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{church.name}</h3>
                      <p className="text-sm text-gray-500">{church.city || 'No city'}</p>
                    </div>
                  </div>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                    church.is_active !== false
                      ? 'bg-green-100 text-green-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {church.is_active !== false ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <div className="space-y-2 mb-4">
                  {church.email && (
                    <p className="text-sm text-gray-600 truncate">
                      <span className="font-medium">Email: </span>
                      {church.email}
                    </p>
                  )}
                  {church.phone && (
                    <p className="text-sm text-gray-600">
                      <span className="font-medium">Phone: </span>
                      {church.phone}
                    </p>
                  )}
                </div>

                {/* Accounts actions */}
                <div className="flex justify-between items-center pt-4 border-t border-gray-200">
                  <button
                    onClick={() => openAccountsPreview(church)}
                    className="text-sm text-[rgb(31,178,86)] hover:underline flex items-center"
                  >
                    <EyeIcon className="h-4 w-4 mr-1" />
                    View Chart
                  </button>
                  <button
                    onClick={() => handleSeedAccounts(church)}
                    disabled={seedingId === church.id}
                    className="text-sm text-[rgb(31,178,86)] hover:underline flex items-center disabled:opacity-50"
                  >
                    {seedingId === church.id ? (
                      <>
                        <ArrowPathIcon className="h-4 w-4 mr-1 animate-spin" />
                        Seeding…
                      </>
                    ) : (
                      <>
                        <SparklesIcon className="h-4 w-4 mr-1" />
                        Seed Chart
                      </>
                    )}
                  </button>
                </div>

                <div className="flex justify-end space-x-2 pt-4">
                  <button
                    onClick={() => {
                      setSelectedChurch(church);
                      setShowForm(true);
                    }}
                    className="p-2 text-gray-600 hover:text-blue-600 hover:bg-gray-100 rounded-lg"
                    title="Edit Church"
                  >
                    <PencilIcon className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => handleDeleteChurch(church.id)}
                    className="p-2 text-gray-600 hover:text-red-600 hover:bg-gray-100 rounded-lg"
                    title="Delete Church"
                  >
                    <TrashIcon className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Church Form Modal */}
      <AnimatePresence>
        {showForm && (
          <ChurchForm
            church={selectedChurch}
            onClose={() => { setShowForm(false); setSelectedChurch(null); }}
            onSubmit={selectedChurch
              ? (data) => handleUpdateChurch(selectedChurch.id, data)
              : handleCreateChurch
            }
          />
        )}
      </AnimatePresence>

      {/* Accounts preview modal */}
      <AnimatePresence>
        {showAccounts && accountsForChurch && (
          <AccountsPreviewModal
            church={selectedChurch}
            data={accountsForChurch}
            loading={accountsLoading}
            onClose={() => {
              setShowAccounts(false);
              setAccountsForChurch(null);
              setSelectedChurch(null);
            }}
            onSeed={() => handleSeedAccounts(selectedChurch)}
            seeding={seedingId === selectedChurch?.id}
          />
        )}
      </AnimatePresence>

      {/* Bank / petty cash modals retained */}
      <AnimatePresence>
        {showBankAccounts && selectedChurch && (
          <BankAccountsModal
            church={selectedChurch}
            accounts={bankAccounts}
            onClose={() => { setShowBankAccounts(false); setSelectedChurch(null); }}
            onCreate={async (data) => toast.error('Bank accounts are managed via Chart of Accounts')}
            onUpdate={async () => toast.error('Bank accounts are managed via Chart of Accounts')}
            onDelete={async () => toast.error('Bank accounts are managed via Chart of Accounts')}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPettyCash && selectedChurch && (
          <PettyCashModal
            church={selectedChurch}
            funds={pettyCashFunds}
            onClose={() => { setShowPettyCash(false); setSelectedChurch(null); }}
            onCreate={async () => toast.error('Petty cash setup coming soon')}
            onUpdate={async () => toast.error('Petty cash setup coming soon')}
            onDelete={async () => toast.error('Petty cash setup coming soon')}
            onTopup={async () => toast.error('Petty cash setup coming soon')}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// ─── Church form ──────────────────────────────────────────
const ChurchForm = ({ church, onClose, onSubmit }) => {
  const [formData, setFormData] = useState({
    name: church?.name || '',
    legal_name: church?.legal_name || '',
    address: church?.address || '',
    city: church?.city || '',
    state: church?.state || '',
    country: church?.country || 'Ghana',
    phone: church?.phone || '',
    email: church?.email || '',
    website: church?.website || '',
    tax_id: church?.tax_id || '',
    founded_date: church?.founded_date?.split('T')[0] || '',
    description: church?.description || '',
    is_active: church?.is_active ?? true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!formData.name.trim()) e.name = 'Name is required';
    if (formData.email && !/\S+@\S+\.\S+/.test(formData.email)) e.email = 'Invalid email';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await onSubmit(formData);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const set = (k, v) => setFormData((f) => ({ ...f, [k]: v }));

  return (
    <Modal title={church ? 'Edit Church' : 'Create New Church'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700">Church Name *</label>
            <input
              value={formData.name}
              onChange={(e) => set('name', e.target.value)}
              className={`mt-1 block w-full border-gray-300 rounded-md ${errors.name ? 'border-red-300' : ''}`}
            />
            {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Phone</label>
            <input
              value={formData.phone}
              onChange={(e) => set('phone', e.target.value)}
              className="mt-1 block w-full border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input
              value={formData.email}
              onChange={(e) => set('email', e.target.value)}
              className="mt-1 block w-full border-gray-300 rounded-md"
            />
          </div>
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700">Address</label>
            <input
              value={formData.address}
              onChange={(e) => set('address', e.target.value)}
              className="mt-1 block w-full border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">City</label>
            <input
              value={formData.city}
              onChange={(e) => set('city', e.target.value)}
              className="mt-1 block w-full border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">State/Region</label>
            <input
              value={formData.state}
              onChange={(e) => set('state', e.target.value)}
              className="mt-1 block w-full border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Country</label>
            <input
              value={formData.country}
              onChange={(e) => set('country', e.target.value)}
              className="mt-1 block w-full border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Founded Date</label>
            <input
              type="date"
              value={formData.founded_date}
              onChange={(e) => set('founded_date', e.target.value)}
              className="mt-1 block w-full border-gray-300 rounded-md"
            />
          </div>
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <textarea
              rows="3"
              value={formData.description}
              onChange={(e) => set('description', e.target.value)}
              className="mt-1 block w-full border-gray-300 rounded-md"
            />
          </div>
          <div className="col-span-2 flex items-center">
            <input
              type="checkbox"
              checked={formData.is_active}
              onChange={(e) => set('is_active', e.target.checked)}
              className="h-4 w-4 text-[rgb(31,178,86)] rounded"
            />
            <label className="ml-2 text-sm">Active Church</label>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t">
          <button type="button" onClick={onClose} className="px-4 py-2 border rounded-md">
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 bg-[rgb(31,178,86)] text-white rounded-md disabled:opacity-50"
          >
            {submitting ? 'Saving…' : church ? 'Update Church' : 'Create Church'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

// ─── Accounts preview modal ───────────────────────────────
const AccountsPreviewModal = ({ church, data, loading, onClose, onSeed, seeding }) => {
  const accounts = data.accounts || [];
  const grouped = accounts.reduce((acc, a) => {
    const t = a.account_type || 'OTHER';
    (acc[t] = acc[t] || []).push(a);
    return acc;
  }, {});

  return (
    <Modal title={`Chart of Accounts — ${church?.name || ''}`} onClose={onClose} wide>
      {loading ? (
        <div className="py-12 text-center">
          <ArrowPathIcon className="h-8 w-8 animate-spin text-[rgb(31,178,86)] mx-auto" />
        </div>
      ) : accounts.length === 0 ? (
        <div className="py-12 text-center">
          <DocumentTextIcon className="h-12 w-12 mx-auto text-gray-300 mb-3" />
          <p className="text-gray-600 mb-4">
            This church has no accounts yet. Seed the standard chart to get started.
          </p>
          <button
            onClick={onSeed}
            disabled={seeding}
            className="px-4 py-2 bg-[rgb(31,178,86)] text-white rounded-lg disabled:opacity-50 inline-flex items-center"
          >
            <SparklesIcon className="h-4 w-4 mr-2" />
            {seeding ? 'Seeding…' : 'Seed Standard Chart'}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-between items-center text-sm text-gray-600">
            <span>{accounts.length} accounts</span>
            <button
              onClick={onSeed}
              disabled={seeding}
              className="text-[rgb(31,178,86)] hover:underline disabled:opacity-50"
            >
              {seeding ? 'Seeding…' : '+ Add missing standard accounts'}
            </button>
          </div>

          {Object.entries(grouped).map(([type, list]) => (
            <div key={type} className="border rounded-lg overflow-hidden">
              <div className="px-4 py-2 bg-gray-50 font-medium text-sm">{type} ({list.length})</div>
              <table className="w-full text-sm">
                <tbody className="divide-y">
                  {list.map((a) => (
                    <tr key={a.id} className="hover:bg-gray-50">
                      <td className="px-4 py-2 font-mono text-gray-600 w-20">{a.account_code}</td>
                      <td className="px-4 py-2">{a.name}</td>
                      <td className="px-4 py-2 text-gray-500 text-xs">{a.category || '—'}</td>
                      <td className="px-4 py-2 text-right font-medium">
                        {formatCurrency(a.current_balance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
};

// ─── Bank Accounts Modal (stub, since accounts are managed via Chart) ──
const BankAccountsModal = ({ church, accounts, onClose }) => (
  <Modal title={`Bank Accounts — ${church.name}`} onClose={onClose}>
    <div className="text-center py-12 text-gray-600">
      <BanknotesIcon className="h-12 w-12 mx-auto text-gray-300 mb-3" />
      <p>Bank accounts are managed via <strong>Chart of Accounts</strong>.</p>
      <p className="text-sm mt-1">Use the "View Chart" button on the church card.</p>
    </div>
  </Modal>
);

// ─── Petty Cash Modal (stub) ──────────────────────────────
const PettyCashModal = ({ church, funds, onClose }) => (
  <Modal title={`Petty Cash — ${church.name}`} onClose={onClose}>
    <div className="text-center py-12 text-gray-600">
      <CurrencyDollarIcon className="h-12 w-12 mx-auto text-gray-300 mb-3" />
      <p>Petty cash setup coming soon.</p>
    </div>
  </Modal>
);

// ─── Generic Modal ────────────────────────────────────────
const Modal = ({ title, onClose, children, wide }) => (
  <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50 p-4">
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`bg-white rounded-xl p-6 w-full ${wide ? 'max-w-4xl' : 'max-w-2xl'} max-h-[90vh] overflow-y-auto`}
    >
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-900">{title}</h2>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
          <XCircleIcon className="h-6 w-6" />
        </button>
      </div>
      {children}
    </motion.div>
  </div>
);

export default ChurchManagement;