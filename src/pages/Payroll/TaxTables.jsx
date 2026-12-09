// src/pages/Payroll/TaxTables.jsx
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  FunnelIcon,
  ArrowPathIcon,
  DocumentTextIcon,
  CalculatorIcon,
} from '@heroicons/react/24/outline';
import { payrollService } from '../../services/payrollService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorAlert from '../../components/common/ErrorAlert';

function TaxTables() {
  const currentYear = new Date().getFullYear();
  const [yearFilter, setYearFilter] = useState(currentYear);
  const [showFilters, setShowFilters] = useState(false);

  // Generate year options (current year - 5 to current year + 2)
  const yearOptions = [];
  for (let i = currentYear - 5; i <= currentYear + 2; i++) {
    yearOptions.push(i);
  }

  // Fetch tax tables — backend returns { year, tax_brackets: [...], ssnit_rates: {...}, currency }
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['taxTables', yearFilter],
    queryFn: () => payrollService.getTaxTables({ year: yearFilter }),
  });

  const formatCurrency = (amount) => {
    if (amount === null || amount === undefined) return '—';
    return new Intl.NumberFormat('en-GH', {
      style: 'currency',
      currency: 'GHS',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  // Backend response shape: { year, tax_brackets: [...], ssnit_rates: {...} }
  const taxBrackets = data?.tax_brackets || [];
  const ssnitRates = data?.ssnit_rates || { employee_rate: 0.055, employer_rate: 0.13 };
  const employeeRatePct = (ssnitRates.employee_rate * 100).toFixed(1);
  const employerRatePct = (ssnitRates.employer_rate * 100).toFixed(1);

  if (isLoading) return <LoadingSpinner />;
  if (error) return <ErrorAlert message="Failed to load tax tables" />;

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-8">
      {/* Header — no "Add" button because backend is read-only */}
      <div className="sm:flex sm:items-center">
        <div className="sm:flex-auto">
          <h1 className="text-2xl font-semibold text-gray-900">Tax Tables</h1>
          <p className="mt-2 text-sm text-gray-700">
            Ghana PAYE tax brackets and statutory deduction rates used by the payroll engine.
            These are system defaults — no editing is allowed.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="mt-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            className="inline-flex items-center rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
          >
            <FunnelIcon className="h-4 w-4 mr-2" />
            Filters
          </button>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50"
          >
            <ArrowPathIcon className="h-4 w-4 mr-2" />
            Refresh
          </button>
        </div>

        {showFilters && (
          <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tax Year
                </label>
                <select
                  value={yearFilter}
                  onChange={(e) => setYearFilter(parseInt(e.target.value))}
                  className="block w-full rounded-md border-0 py-1.5 text-gray-900 ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-[rgb(31,178,86)] sm:text-sm"
                >
                  {yearOptions.map((year) => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-gray-500">
                  Backend currently returns the same brackets for all years.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SSNIT Rates Card */}
      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="text-sm font-medium text-blue-800 mb-2 flex items-center">
          <CalculatorIcon className="h-4 w-4 mr-1" />
          Current SSNIT Rates
        </h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-blue-600">Employee Contribution:</span>
            <span className="ml-2 font-medium text-blue-900">{employeeRatePct}%</span>
          </div>
          <div>
            <span className="text-blue-600">Employer Contribution:</span>
            <span className="ml-2 font-medium text-blue-900">{employerRatePct}%</span>
          </div>
        </div>
      </div>

      {/* Tax Brackets Table (read-only) */}
      <div className="mt-8 flow-root">
        <div className="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
          <div className="inline-block min-w-full py-2 align-middle sm:px-6 lg:px-8">
            <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 sm:rounded-lg">
              <table className="min-w-full divide-y divide-gray-300">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 sm:pl-6">
                      Income Range
                    </th>
                    <th scope="col" className="px-3 py-3.5 text-right text-sm font-semibold text-gray-900">
                      Base Tax
                    </th>
                    <th scope="col" className="px-3 py-3.5 text-right text-sm font-semibold text-gray-900">
                      Tax Rate
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {taxBrackets.map((bracket, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-6">
                        {formatCurrency(bracket.min_income)}
                        {bracket.max_income
                          ? ` – ${formatCurrency(bracket.max_income)}`
                          : ' and above'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-right text-gray-500">
                        {formatCurrency(bracket.base_tax || 0)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-right font-medium">
                        {(bracket.rate * 100).toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                  {taxBrackets.length === 0 && (
                    <tr>
                      <td colSpan="3" className="text-center py-12 text-gray-500">
                        No tax brackets available for {yearFilter}.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Tax Calculation Example — computed from actual brackets (not hardcoded) */}
      {taxBrackets.length > 0 && (
        <div className="mt-8 bg-gray-50 rounded-lg p-6">
          <h3 className="text-sm font-medium text-gray-700 mb-4 flex items-center">
            <DocumentTextIcon className="h-4 w-4 mr-1" />
            Tax Calculation Example (Monthly)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[5000, 10000, 20000].map((gross) => {
              const tax = calculatePayeFromBrackets(gross, taxBrackets);
              return (
                <div key={gross} className="bg-white p-4 rounded-lg border border-gray-200">
                  <p className="text-xs text-gray-500 mb-1">Gross Income: {formatCurrency(gross)}</p>
                  <p className="text-sm font-medium text-red-600">
                    PAYE Tax: {formatCurrency(tax)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// Compute PAYE using the same bracket logic as the backend's calculate_paye_tax()
function calculatePayeFromBrackets(gross, brackets) {
  let tax = 0;
  for (const b of brackets) {
    const min = Number(b.min_income) || 0;
    const max = b.max_income != null ? Number(b.max_income) : Infinity;
    const rate = Number(b.rate) || 0;
    if (gross > min) {
      const taxable = Math.min(gross, max) - min;
      if (taxable > 0) tax += taxable * rate;
    } else {
      break;
    }
  }
  return Math.round(tax * 100) / 100;
}

export default TaxTables;