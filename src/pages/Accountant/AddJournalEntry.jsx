// src/pages/Accountant/AddJournalEntry.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  PlusIcon,
  TrashIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/outline';
import { accountantService } from '../../services/accountant';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatCurrency } from '../../utils/formatters';
import toast from 'react-hot-toast';

const today = () => new Date().toISOString().split('T')[0];

const emptyLine = () => ({
  account_id: '',
  debit: '',
  credit: '',
  description: '',
});

export default function AddJournalEntry() {
  const navigate = useNavigate();
  const { id: editId } = useParams();           // FIX #3: edit mode support
  const isEditMode = Boolean(editId);

  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const [form, setForm] = useState({
    entry_date: today(),
    description: '',
    reference: '',
    notes: '',
    lines: [emptyLine(), emptyLine()],
  });

  // ---- Load accounts + (if editing) the entry ----
  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setLoadError(null);

        const [accountsList, existingEntry] = await Promise.all([
          accountantService.getAccountsForJournal(),
          isEditMode ? accountantService.getJournalEntry(editId) : Promise.resolve(null),
        ]);

        if (!accountsList || accountsList.length === 0) {
          setLoadError('No accounts found. Please create your Chart of Accounts first.');
        }
        setAccounts(accountsList || []);

        if (existingEntry) {
          if (!['DRAFT', 'RETURNED'].includes((existingEntry.status || '').toUpperCase())) {
            toast.error('Only DRAFT or RETURNED entries can be edited');
            navigate('/accountant/journal-entries');
            return;
          }
          setForm({
            entry_date: existingEntry.entry_date?.split('T')[0] || today(),
            description: existingEntry.description || '',
            reference: existingEntry.reference || '',
            notes: existingEntry.notes || '',
            lines: (existingEntry.lines || []).map((l) => ({
              account_id: String(l.account_id || ''),
              debit: l.debit ? String(l.debit) : '',
              credit: l.credit ? String(l.credit) : '',
              description: l.description || '',
            })),
          });
        }
      } catch (err) {
        console.error('Failed to load:', err);
        setLoadError('Failed to load data. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [editId, isEditMode, navigate]);

  // ---- Totals ----
  const totals = form.lines.reduce(
    (acc, line) => ({
      debit: acc.debit + (parseFloat(line.debit) || 0),
      credit: acc.credit + (parseFloat(line.credit) || 0),
    }),
    { debit: 0, credit: 0 }
  );
  const difference = Math.round((totals.debit - totals.credit) * 100) / 100;
  const isBalanced = Math.abs(difference) < 0.01;

  // ---- Handlers ----
  const updateField = (field, value) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const updateLine = (index, field, value) => {
    setForm((prev) => {
      const lines = [...prev.lines];
      lines[index] = { ...lines[index], [field]: value };
      if (field === 'debit' && value && parseFloat(value) > 0) lines[index].credit = '';
      if (field === 'credit' && value && parseFloat(value) > 0) lines[index].debit = '';
      return { ...prev, lines };
    });
  };

  const addLine = () =>
    setForm((prev) => ({ ...prev, lines: [...prev.lines, emptyLine()] }));

  const removeLine = (index) =>
    setForm((prev) => ({
      ...prev,
      lines: prev.lines.filter((_, i) => i !== index),
    }));

  // FIX #2: dual submit path
  const handleSubmit = async (e, submitForApproval) => {
    e.preventDefault();

    if (!form.entry_date) return toast.error('Date is required');
    if (!form.description.trim()) return toast.error('Description is required');
    if (form.lines.length < 2)
      return toast.error('A journal entry needs at least 2 lines');

    const cleanedLines = form.lines.filter(
      (l) => l.account_id && (parseFloat(l.debit) > 0 || parseFloat(l.credit) > 0)
    );

    if (cleanedLines.length < 2)
      return toast.error('Every line must have an account and an amount');

    if (!isBalanced)
      return toast.error(`Entry is out of balance by ${formatCurrency(Math.abs(difference))}`);

        // NEW: Pre-flight negative-balance check
    const projected = {};
    for (const line of cleanedLines) {
      if (!line.account_id) continue;
      const acc = accounts.find(a => String(a.id) === String(line.account_id));
      if (!acc || acc.account_type !== 'ASSET') continue;
      if (acc.category === 'Fixed Assets' || acc.category === 'Tangible Assets') continue;
      if (/accumulated depreciation/i.test(acc.name)) continue;

      const current = Number(acc.current_balance || 0);
      const delta =
        (parseFloat(line.debit) || 0) - (parseFloat(line.credit) || 0);
      projected[line.account_id] =
        (projected[line.account_id] ?? current) + delta;
    }

    for (const [accountId, bal] of Object.entries(projected)) {
      if (bal < -0.01) {
        const acc = accounts.find(a => String(a.id) === String(accountId));
        return toast.error(
          `${acc.name} would go negative: GH₵ ${bal.toFixed(2)} ` +
          `(current: GH₵ ${Number(acc.current_balance || 0).toFixed(2)})`
        );
      }
    }
    
    const payload = {
      entry_date: form.entry_date,
      description: form.description,
      reference: form.reference,
      notes: form.notes,
      lines: cleanedLines.map((l) => ({
        account_id: parseInt(l.account_id, 10),
        debit: parseFloat(l.debit) || 0,
        credit: parseFloat(l.credit) || 0,
        description: l.description || '',
      })),
      submit_for_approval: submitForApproval,
    };

    try {
      setSubmitting(true);
      if (isEditMode) {
        await accountantService.updateJournalEntry(editId, payload);
      } else {
        await accountantService.createJournalEntry(payload);
      }
      toast.success(
        submitForApproval
          ? 'Entry submitted for treasurer approval'
          : isEditMode
          ? 'Draft updated'
          : 'Draft saved'
      );
      navigate('/accountant/journal-entries');
    } catch (err) {
      console.error('Save journal entry failed:', err);
      const msg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Failed to save journal entry';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const accountsByType = accounts.reduce((acc, a) => {
    const t = a.account_type || 'OTHER';
    (acc[t] = acc[t] || []).push(a);
    return acc;
  }, {});

  if (loading) return <LoadingSpinner fullScreen />;

  if (loadError) {
    return (
      <div className="max-w-2xl mx-auto mt-10 bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
        <ExclamationTriangleIcon className="h-12 w-12 text-red-500 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-gray-900 mb-2">
          Cannot {isEditMode ? 'edit' : 'create'} journal entry
        </h2>
        <p className="text-sm text-gray-600 mb-4">{loadError}</p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Retry
          </button>
          <button
            onClick={() => navigate('/accountant/chart-of-accounts')}
            className="px-4 py-2 bg-[rgb(31,178,86)] text-white rounded-lg hover:bg-[rgb(25,142,69)]"
          >
            Manage Chart of Accounts
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto py-8 px-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {isEditMode ? 'Edit Journal Entry' : 'New Journal Entry'}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Record a debit and credit that balance
          </p>
        </div>
        <button
          onClick={() => navigate('/accountant/journal-entries')}
          className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 bg-white hover:bg-gray-50"
        >
          Cancel
        </button>
      </div>

      <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-6">
        {/* Header fields */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={form.entry_date}
                onChange={(e) => updateField('entry_date', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[rgb(31,178,86)] focus:border-transparent"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Reference</label>
              <input
                type="text"
                value={form.reference}
                onChange={(e) => updateField('reference', e.target.value)}
                placeholder="e.g. INV-2024-001"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[rgb(31,178,86)] focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="What is this entry for?"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[rgb(31,178,86)] focus:border-transparent"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => updateField('notes', e.target.value)}
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[rgb(31,178,86)] focus:border-transparent"
            />
          </div>
        </div>

        {/* Lines */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-3 border-b border-gray-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-900">Journal Lines</h2>
            <button
              type="button"
              onClick={addLine}
              className="inline-flex items-center px-3 py-1.5 text-sm text-[rgb(31,178,86)] hover:bg-green-50 rounded-lg"
            >
              <PlusIcon className="h-4 w-4 mr-1" />
              Add line
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left font-medium text-gray-600">Account</th>
                  <th className="px-4 py-2 text-left font-medium text-gray-600">Description</th>
                  <th className="px-4 py-2 text-right font-medium text-gray-600 w-32">Debit</th>
                  <th className="px-4 py-2 text-right font-medium text-gray-600 w-32">Credit</th>
                  <th className="px-4 py-2 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {form.lines.map((line, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-2">
                      <select
                        value={line.account_id}
                        onChange={(e) => updateLine(idx, 'account_id', e.target.value)}
                        className="w-full min-w-[220px] px-2 py-1.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[rgb(31,178,86)] focus:border-transparent"
                        required
                      >
                        <option value="">Select account…</option>
                        {Object.entries(accountsByType).map(([type, list]) => (
                          <optgroup key={type} label={type}>
                            {list.map((acc) => (
                              <option key={acc.id} value={acc.id}>
                                {acc.account_code ? `${acc.account_code} — ` : ''}
                                {acc.name}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-2">
                      <input
                        type="text"
                        value={line.description}
                        onChange={(e) => updateLine(idx, 'description', e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[rgb(31,178,86)] focus:border-transparent"
                        placeholder="Optional note"
                      />
                    </td>
                    <td className="px-4 py-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={line.debit}
                        onChange={(e) => updateLine(idx, 'debit', e.target.value)}
                        className="w-full px-2 py-1.5 text-right border border-gray-300 rounded-lg focus:ring-2 focus:ring-[rgb(31,178,86)] focus:border-transparent"
                        placeholder="0.00"
                      />
                    </td>
                    <td className="px-4 py-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={line.credit}
                        onChange={(e) => updateLine(idx, 'credit', e.target.value)}
                        className="w-full px-2 py-1.5 text-right border border-gray-300 rounded-lg focus:ring-2 focus:ring-[rgb(31,178,86)] focus:border-transparent"
                        placeholder="0.00"
                      />
                    </td>
                    <td className="px-4 py-2 text-center">
                      {form.lines.length > 2 && (
                        <button
                          type="button"
                          onClick={() => removeLine(idx)}
                          className="p-1 text-red-500 hover:bg-red-50 rounded"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-gray-50 font-semibold">
                <tr>
                  <td colSpan={2} className="px-4 py-3 text-right">Totals:</td>
                  <td className="px-4 py-3 text-right text-green-700">
                    {formatCurrency(totals.debit)}
                  </td>
                  <td className="px-4 py-3 text-right text-red-700">
                    {formatCurrency(totals.credit)}
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* FIX #2: dual action footer */}
          <div className="px-6 py-3 border-t border-gray-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white">
            <div
              className={`text-sm font-medium flex items-center gap-2 ${
                isBalanced ? 'text-green-700' : 'text-red-700'
              }`}
            >
              {isBalanced ? (
                <>
                  <CheckCircleIcon className="h-4 w-4" /> Balanced
                </>
              ) : (
                <>
                  <ExclamationTriangleIcon className="h-4 w-4" /> Out of balance by{' '}
                  {formatCurrency(Math.abs(difference))}
                </>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={submitting || !isBalanced}
                onClick={(e) => handleSubmit(e, false)}
                className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? 'Saving…' : 'Save Draft'}
              </button>
              <button
                type="button"
                disabled={submitting || !isBalanced}
                onClick={(e) => handleSubmit(e, true)}
                className="px-5 py-2 bg-[rgb(31,178,86)] text-white rounded-lg hover:bg-[rgb(25,142,69)] disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-2"
              >
                {submitting ? (
                  <><ArrowPathIcon className="h-4 w-4 animate-spin" /> Submitting…</>
                ) : (
                  'Submit for Approval'
                )}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}