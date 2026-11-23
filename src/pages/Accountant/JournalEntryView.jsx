// pages/Accountant/JournalEntryView.jsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeftIcon,
  DocumentTextIcon,
  PrinterIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  ArrowUturnLeftIcon,
  CalendarIcon,
  UserIcon,
  HashtagIcon,
  PencilSquareIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import { accountantService } from '../../services/accountant';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const JournalEntryView = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [entry, setEntry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ---- Load entry ----
  useEffect(() => {
    let cancelled = false;

    const loadEntry = async () => {
      try {
        setLoading(true);
        setError(null);

        console.log('[JournalEntryView] Loading entry id:', id);

        // Try the canonical method first; fall back to alternatives if the
        // service doesn't expose it.
        let raw;
        if (typeof accountantService.getJournalEntry === 'function') {
          raw = await accountantService.getJournalEntry(id);
        } else if (typeof accountantService.getJournalEntryById === 'function') {
          raw = await accountantService.getJournalEntryById(id);
        } else if (typeof accountantService.getJournalEntries === 'function') {
          // Last resort: fetch the list and pick the matching entry
          const list = await accountantService.getJournalEntries({ perPage: 500 });
          const items = list?.entries || list?.items || [];
          raw = items.find((e) => String(e.id) === String(id));
        } else {
          throw new Error(
            'accountantService has no getJournalEntry/getJournalEntryById method'
          );
        }

        console.log('[JournalEntryView] Raw API response:', raw);

        if (!raw) {
          if (!cancelled) setError('Journal entry not found');
          return;
        }

        // Normalise the response shape — backend might return
        //   { entry: {...} }  OR  { journal_entry: {...} }  OR  { ...entry }
        const data =
          raw.entry ||
          raw.journal_entry ||
          raw.journalEntry ||
          raw.data ||
          raw;

        // Normalise lines — some endpoints use `lines`, some use `journal_lines`
        const lines = data.lines || data.journal_lines || data.journalLines || [];

        // Compute totals if the backend didn't send them
        const total_debit =
          data.total_debit ??
          lines.reduce((sum, l) => sum + Number(l.debit || 0), 0);
        const total_credit =
          data.total_credit ??
          lines.reduce((sum, l) => sum + Number(l.credit || 0), 0);

        const normalised = {
          ...data,
          lines: lines.map((line) => ({
            ...line,
            // Some endpoints send `account` nested, some send `account_name`
            account_name:
              line.account_name ||
              line.account?.name ||
              line.account?.account_name ||
              `Account #${line.account_id}`,
            account_code:
              line.account_code ||
              line.account?.account_code ||
              line.account?.code ||
              '',
            account_type:
              line.account_type || line.account?.account_type || '',
            debit: Number(line.debit || 0),
            credit: Number(line.credit || 0),
            description: line.description || '',
          })),
          total_debit: Number(total_debit || 0),
          total_credit: Number(total_credit || 0),
          status: String(data.status || 'DRAFT').toUpperCase(),
          entry_number: data.entry_number || data.journalNumber || '-',
          entry_date: data.entry_date || data.date || null,
          description: data.description || '',
          reference: data.reference || '',
          notes: data.notes || '',
          created_by_name:
            data.created_by_name ||
            data.createdBy ||
            data.created_by_user?.full_name ||
            'System',
          approved_by_name:
            data.approved_by_name || data.approved_by_user?.full_name || null,
          posted_by_name:
            data.posted_by_name || data.posted_by_user?.full_name || null,
        };

        console.log('[JournalEntryView] Normalised entry:', normalised);

        if (!cancelled) setEntry(normalised);
      } catch (err) {
        console.error('[JournalEntryView] Load failed:', err);
        if (!cancelled) {
          setError(
            err.response?.data?.error ||
              err.message ||
              'Failed to load journal entry'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    if (id) loadEntry();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // ---- Helpers ----
  const formatCurrency = (amount) =>
    new Intl.NumberFormat('en-GH', {
      style: 'currency',
      currency: 'GHS',
    }).format(Number(amount) || 0);

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-GH', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const getStatusBadge = (status) => {
    const styles = {
      DRAFT: { bg: 'bg-gray-100', text: 'text-gray-700', icon: ClockIcon },
      PENDING: { bg: 'bg-yellow-100', text: 'text-yellow-800', icon: ClockIcon },
      APPROVED: { bg: 'bg-green-100', text: 'text-green-800', icon: CheckCircleIcon },
      REJECTED: { bg: 'bg-red-100', text: 'text-red-800', icon: XCircleIcon },
      RETURNED: { bg: 'bg-orange-100', text: 'text-orange-800', icon: ArrowUturnLeftIcon },
      POSTED: { bg: 'bg-purple-100', text: 'text-purple-800', icon: CheckCircleIcon },
      VOID: { bg: 'bg-gray-100', text: 'text-gray-700', icon: XCircleIcon },
    };
    const s = styles[status] || styles.DRAFT;
    const Icon = s.icon;
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${s.bg} ${s.text}`}
      >
        <Icon className="h-4 w-4" />
        {status}
      </span>
    );
  };

  // ---- Render states ----
  if (loading) return <LoadingSpinner fullScreen />;

  if (error || !entry) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 max-w-md w-full text-center">
          <ExclamationTriangleIcon className="h-14 w-14 text-red-500 mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-gray-900 mb-2">
            Cannot view this journal entry
          </h2>
          <p className="text-sm text-gray-600 mb-6">
            {error || 'The entry could not be found.'}
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => navigate('/accountant/journal-entries')}
              className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Back to entries
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-[rgb(31,178,86)] text-white rounded-lg text-sm font-medium hover:bg-[rgb(25,142,69)]"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isBalanced =
    Math.abs(entry.total_debit - entry.total_credit) < 0.01;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back + actions */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate('/accountant/journal-entries')}
            className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            Back to Journal Entries
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-3 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              <PrinterIcon className="h-4 w-4" />
              Print
            </button>
            {(entry.status === 'DRAFT' || entry.status === 'RETURNED' || entry.status === 'REJECTED') && (
              <button
                onClick={() =>
                  navigate(`/accountant/journal-entries/edit/${entry.id}`)
                }
                className="inline-flex items-center gap-2 px-3 py-2 text-sm text-white bg-[rgb(31,178,86)] rounded-lg hover:bg-[rgb(25,142,69)]"
              >
                <PencilSquareIcon className="h-4 w-4" />
                Edit
              </button>
            )}
          </div>
        </div>

        {/* Header card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <DocumentTextIcon className="h-6 w-6 text-[rgb(31,178,86)]" />
                <h1 className="text-2xl font-bold text-gray-900">
                  Journal Entry
                </h1>
                {getStatusBadge(entry.status)}
              </div>
              <p className="text-sm text-gray-500">{entry.description}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500 uppercase tracking-wide">
                Entry Number
              </p>
              <p className="text-lg font-mono font-semibold text-gray-900">
                {entry.entry_number}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-gray-100">
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-1 flex items-center gap-1">
                <CalendarIcon className="h-3 w-3" /> Date
              </p>
              <p className="text-sm font-medium text-gray-900">
                {formatDate(entry.entry_date)}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-1 flex items-center gap-1">
                <HashtagIcon className="h-3 w-3" /> Reference
              </p>
              <p className="text-sm font-medium text-gray-900">
                {entry.reference || '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-1 flex items-center gap-1">
                <UserIcon className="h-3 w-3" /> Created by
              </p>
              <p className="text-sm font-medium text-gray-900">
                {entry.created_by_name}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">
                {entry.status === 'POSTED' ? 'Posted by' : 'Approved by'}
              </p>
              <p className="text-sm font-medium text-gray-900">
                {entry.status === 'POSTED'
                  ? entry.posted_by_name || '—'
                  : entry.approved_by_name || '—'}
              </p>
            </div>
          </div>

          {entry.notes && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">
                Notes
              </p>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">
                {entry.notes}
              </p>
            </div>
          )}
        </div>

        {/* Lines table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-6">
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900">
              Journal Lines
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Account
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Description
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    Debit
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    Credit
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {entry.lines.length === 0 ? (
                  <tr>
                    <td
                      colSpan="4"
                      className="px-6 py-12 text-center text-gray-500"
                    >
                      <DocumentTextIcon className="h-10 w-10 mx-auto mb-2 text-gray-300" />
                      <p className="text-sm">
                        No journal lines were returned for this entry.
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        The entry may not have been saved correctly.
                      </p>
                    </td>
                  </tr>
                ) : (
                  entry.lines.map((line, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="px-6 py-3 text-sm text-gray-900">
                        <span className="font-medium">
                          {line.account_code && (
                            <span className="text-gray-500 font-mono mr-2">
                              {line.account_code}
                            </span>
                          )}
                          {line.account_name}
                        </span>
                        {line.account_type && (
                          <span className="ml-2 inline-block px-1.5 py-0.5 text-[10px] uppercase tracking-wide rounded bg-gray-100 text-gray-600">
                            {line.account_type}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-3 text-sm text-gray-600">
                        {line.description || '—'}
                      </td>
                      <td className="px-6 py-3 text-sm text-right font-medium text-green-600">
                        {line.debit > 0 ? formatCurrency(line.debit) : '—'}
                      </td>
                      <td className="px-6 py-3 text-sm text-right font-medium text-red-600">
                        {line.credit > 0 ? formatCurrency(line.credit) : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot className="bg-gray-50 font-semibold">
                <tr>
                  <td colSpan="2" className="px-6 py-3 text-right text-sm">
                    Totals
                  </td>
                  <td className="px-6 py-3 text-right text-sm text-green-700">
                    {formatCurrency(entry.total_debit)}
                  </td>
                  <td className="px-6 py-3 text-right text-sm text-red-700">
                    {formatCurrency(entry.total_credit)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div
            className={`px-6 py-3 border-t border-gray-100 flex items-center gap-2 text-sm font-medium ${
              isBalanced ? 'text-green-700' : 'text-red-700'
            }`}
          >
            {isBalanced ? (
              <>
                <CheckCircleIcon className="h-4 w-4" />
                Balanced
              </>
            ) : (
              <>
                <ExclamationTriangleIcon className="h-4 w-4" />
                Out of balance by{' '}
                {formatCurrency(Math.abs(entry.total_debit - entry.total_credit))}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default JournalEntryView;