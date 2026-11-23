// pages/Accountant/FinancialStatements.jsx
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  DocumentTextIcon,
  ArrowPathIcon,
  DocumentArrowDownIcon,
  BanknotesIcon,
  CurrencyDollarIcon,
  ScaleIcon,
  BriefcaseIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  CreditCardIcon,
  ChartBarIcon,
  CheckCircleIcon,
  XCircleIcon,
  ChevronDownIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';
import { accountantService } from '../../services/accountant';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatCurrency, formatDate } from '../../utils/formatters';
import toast from 'react-hot-toast';

const FinancialStatements = () => {
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [activeStatement, setActiveStatement] = useState('incomeStatement');
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    asAt: new Date().toISOString().split('T')[0],
  });
  const [statementData, setStatementData] = useState(null);
  const [budgetComparison, setBudgetComparison] = useState(null);
  const [budgetLoading, setBudgetLoading] = useState(false);
  const [error, setError] = useState(null);
  const [expandedCategories, setExpandedCategories] = useState({});

  const statements = [
    { id: 'trialBalance', name: 'Trial Balance', icon: ScaleIcon, color: 'purple' },
    { id: 'incomeStatement', name: 'Income & Expenditure', icon: ArrowTrendingUpIcon, color: 'green' },
    { id: 'balanceSheet', name: 'Balance Sheet', icon: BanknotesIcon, color: 'blue' },
    { id: 'receiptPayment', name: 'Receipt & Payment', icon: CreditCardIcon, color: 'orange' },
    { id: 'cashFlow', name: 'Cash Flow Statement', icon: CurrencyDollarIcon, color: 'cyan' },
  ];

  useEffect(() => { fetchStatementData(); }, [activeStatement, dateRange]);

  const fetchStatementData = async () => {
    try {
      setLoading(true);
      setError(null);
      let data;
      switch (activeStatement) {
        case 'trialBalance':
          data = await accountantService.getTrialBalance(dateRange.asAt);
          break;
        case 'incomeStatement':
          data = await accountantService.getIncomeStatement(dateRange.startDate, dateRange.endDate);
          await fetchBudgetComparison();
          break;
        case 'balanceSheet':
          data = await accountantService.getBalanceSheet(dateRange.asAt);
          break;
        case 'receiptPayment':
          data = await accountantService.getReceiptPaymentAccount(dateRange.startDate, dateRange.endDate);
          break;
        case 'cashFlow':
          data = await accountantService.getCashFlowStatement(dateRange.startDate, dateRange.endDate);
          break;
        default:
          return;
      }
      console.log(`📊 ${activeStatement} data:`, data);
      setStatementData(data);
    } catch (err) {
      console.error('Error fetching statement:', err);
      setError('Failed to load financial statement');
      toast.error('Failed to load financial statement');
    } finally {
      setLoading(false);
    }
  };

  const fetchBudgetComparison = async () => {
    try {
      setBudgetLoading(true);
      const data = await accountantService.getFinancialStatementsWithBudget(dateRange.startDate, dateRange.endDate);
      setBudgetComparison(data.budget_comparison);
    } catch (err) {
      console.warn('Could not fetch budget comparison:', err);
      setBudgetComparison(null);
    } finally {
      setBudgetLoading(false);
    }
  };

  const handleExport = async (format = 'csv') => {
    if (!statementData) { toast.error('No data to export'); return; }
    try {
      setExporting(true);
      let response; let fileName;
      switch (activeStatement) {
        case 'incomeStatement':
          response = await accountantService.exportIncomeStatement(dateRange.startDate, dateRange.endDate, format);
          fileName = `income_statement_${dateRange.startDate}_to_${dateRange.endDate}.${format}`; break;
        case 'balanceSheet':
          response = await accountantService.exportBalanceSheet(dateRange.asAt, format);
          fileName = `balance_sheet_as_at_${dateRange.asAt}.${format}`; break;
        case 'trialBalance':
          response = await accountantService.exportTrialBalance(dateRange.asAt, format);
          fileName = `trial_balance_as_at_${dateRange.asAt}.${format}`; break;
        case 'receiptPayment':
          response = await accountantService.exportReceiptPayment(dateRange.startDate, dateRange.endDate, format);
          fileName = `receipt_payment_${dateRange.startDate}_to_${dateRange.endDate}.${format}`; break;
        case 'cashFlow':
          response = await accountantService.exportCashFlow(dateRange.startDate, dateRange.endDate, format);
          fileName = `cash_flow_${dateRange.startDate}_to_${dateRange.endDate}.${format}`; break;
        default:
          toast('Export not available'); setExporting(false); return;
      }
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url; link.setAttribute('download', fileName);
      document.body.appendChild(link); link.click(); document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success(`Exported as ${format.toUpperCase()}`);
    } catch (err) {
      console.error('Export error:', err);
      toast.error('Failed to export statement');
    } finally { setExporting(false); }
  };

  const toggleCategory = (category) =>
    setExpandedCategories(prev => ({ ...prev, [category]: !prev[category] }));

  const BudgetVarianceCard = () => {
    if (!budgetComparison) {
      return (
        <div className="bg-gray-50 rounded-xl p-6 border border-gray-200 text-center mb-8">
          <ChartBarIcon className="h-12 w-12 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-500">No budget data available for this period</p>
          <p className="text-xs text-gray-400 mt-1">Please ensure budgets are created and approved</p>
        </div>
      );
    }
    const { revenue, expenses, net } = budgetComparison;
    return (
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Budget vs Actual Variance Analysis</h3>
          <div className="flex items-center space-x-2">
            <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded-full">Favorable ↑</span>
            <span className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded-full">Unfavorable ↓</span>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[{ key: 'Revenue', data: revenue, Icon: ArrowTrendingUpIcon },
            { key: 'Expenses', data: expenses, Icon: ArrowTrendingDownIcon },
            { key: 'Net Surplus/(Deficit)', data: net, Icon: ChartBarIcon }].map(({ key, data, Icon }) => (
            <div key={key} className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <Icon className="h-5 w-5 text-gray-600" />
                  <h4 className="font-semibold text-gray-700">{key}</h4>
                </div>
                {data.favorable
                  ? <CheckCircleIcon className="h-5 w-5 text-green-500" />
                  : <XCircleIcon className="h-5 w-5 text-red-500" />}
              </div>
              <div className="space-y-3">
                <div><p className="text-xs text-gray-500">Budgeted</p>
                  <p className="text-xl font-bold text-gray-900">{formatCurrency(data.budget)}</p></div>
                <div><p className="text-xs text-gray-500">Actual</p>
                  <p className="text-xl font-bold text-gray-900">{formatCurrency(data.actual)}</p></div>
                <div className="pt-2 border-t border-gray-100 flex justify-between items-center">
                  <p className="text-sm font-medium text-gray-600">Variance</p>
                  <p className={`text-lg font-bold ${data.favorable ? 'text-green-600' : 'text-red-600'}`}>
                    {data.variance >= 0 ? '+' : ''}{formatCurrency(data.variance)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderTrialBalance = () => {
    if (!statementData?.accounts) return null;
    const { accounts, totalDebits, totalCredits, isBalanced } = statementData;
    const grouped = accounts.reduce((acc, a) => {
      const t = a.type || 'OTHER';
      (acc[t] = acc[t] || []).push(a);
      return acc;
    }, {});
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <p className="text-sm text-gray-500">Total Debits</p>
            <p className="text-2xl font-bold text-green-600">{formatCurrency(totalDebits)}</p>
          </div>
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <p className="text-sm text-gray-500">Total Credits</p>
            <p className="text-2xl font-bold text-red-600">{formatCurrency(totalCredits)}</p>
          </div>
          <div className={`bg-white rounded-lg p-4 border ${isBalanced ? 'border-green-200' : 'border-red-200'}`}>
            <p className="text-sm text-gray-500">Status</p>
            <p className={`text-lg font-bold ${isBalanced ? 'text-green-600' : 'text-red-600'}`}>
              {isBalanced ? '✓ Balanced' : '✗ Not Balanced'}
            </p>
          </div>
        </div>
        <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Account Code</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Account Name</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Debit (GHS)</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Credit (GHS)</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {Object.entries(grouped).map(([type, list]) => (
                <React.Fragment key={type}>
                  <tr className="bg-gray-100">
                    <td colSpan="4" className="px-4 py-2 text-sm font-semibold text-gray-700">{type} ACCOUNTS</td>
                  </tr>
                  {list.map((a, i) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-4 py-2 text-sm font-mono text-gray-600">{a.code}</td>
                      <td className="px-4 py-2 text-sm text-gray-900">{a.name}</td>
                      <td className="px-4 py-2 text-sm text-right text-green-600">{a.debit ? formatCurrency(a.debit) : '-'}</td>
                      <td className="px-4 py-2 text-sm text-right text-red-600">{a.credit ? formatCurrency(a.credit) : '-'}</td>
                    </tr>
                  ))}
                </React.Fragment>
              ))}
              <tr className="bg-gray-200 font-bold">
                <td colSpan="2" className="px-4 py-3 text-sm text-right">GRAND TOTAL</td>
                <td className="px-4 py-3 text-sm text-right text-green-700">{formatCurrency(totalDebits)}</td>
                <td className="px-4 py-3 text-sm text-right text-red-700">{formatCurrency(totalCredits)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderIncomeStatement = () => {
    if (!statementData) return null;
    const revenueItems = statementData.revenue?.items || [];
    const expenseItems = statementData.expenses?.items || [];

    const revenueByCategory = {};
    revenueItems.forEach(item => {
      const cat = item.category || 'Other Revenue';
      if (!revenueByCategory[cat]) revenueByCategory[cat] = { total: 0, items: [] };
      revenueByCategory[cat].total += item.amount;
      revenueByCategory[cat].items.push(item);
    });

    const expenseByCategory = {};
    expenseItems.forEach(item => {
      const cat = item.category || 'Other Expenses';
      if (!expenseByCategory[cat]) expenseByCategory[cat] = { total: 0, items: [] };
      expenseByCategory[cat].total += item.amount;
      expenseByCategory[cat].items.push(item);
    });

    const totalRevenue = statementData.revenue?.total || 0;
    const totalExpenses = statementData.expenses?.total || 0;
    const netIncome = statementData.net_income || 0;

    return (
      <div className="space-y-6">
        {budgetLoading ? <div className="flex justify-center py-8"><LoadingSpinner size="small" /></div> : <BudgetVarianceCard />}

        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 bg-green-50 border-b border-green-200 flex justify-between items-center">
            <h3 className="text-lg font-semibold text-green-700">INCOME</h3>
            <span className="text-sm text-green-600">Total: {formatCurrency(totalRevenue)}</span>
          </div>
          <div className="p-4">
            {Object.keys(revenueByCategory).length > 0 ? (
              Object.entries(revenueByCategory).map(([cat, data]) => (
                <div key={cat} className="mb-4">
                  <button onClick={() => toggleCategory(`revenue_${cat}`)}
                    className="w-full flex items-center justify-between bg-gray-50 p-3 rounded-lg hover:bg-gray-100">
                    <div className="flex items-center">
                      {expandedCategories[`revenue_${cat}`]
                        ? <ChevronDownIcon className="h-4 w-4 text-gray-500 mr-2" />
                        : <ChevronRightIcon className="h-4 w-4 text-gray-500 mr-2" />}
                      <span className="font-semibold text-gray-700">{cat}</span>
                    </div>
                    <span className="font-bold text-green-600">{formatCurrency(data.total)}</span>
                  </button>
                  {expandedCategories[`revenue_${cat}`] && (
                    <div className="mt-2 ml-6 space-y-1">
                      {data.items.map((item, i) => (
                        <div key={i} className="flex justify-between py-1 border-b border-gray-100">
                          <div className="flex items-center">
                            <span className="text-xs font-mono text-gray-500 w-16">{item.account_code || item.code}</span>
                            <span className="text-sm text-gray-600 ml-2">{item.name}</span>
                          </div>
                          <span className="text-sm text-green-600">{formatCurrency(item.amount)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            ) : <p className="text-gray-500 text-center py-4">No income transactions for this period</p>}
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 bg-red-50 border-b border-red-200 flex justify-between items-center">
            <h3 className="text-lg font-semibold text-red-700">EXPENDITURE</h3>
            <span className="text-sm text-red-600">Total: {formatCurrency(totalExpenses)}</span>
          </div>
          <div className="p-4">
            {Object.entries(expenseByCategory).map(([cat, data]) => (
              <div key={cat} className="mb-4">
                <button onClick={() => toggleCategory(`expense_${cat}`)}
                  className="w-full flex items-center justify-between bg-gray-50 p-3 rounded-lg hover:bg-gray-100">
                  <div className="flex items-center">
                    {expandedCategories[`expense_${cat}`]
                      ? <ChevronDownIcon className="h-4 w-4 text-gray-500 mr-2" />
                      : <ChevronRightIcon className="h-4 w-4 text-gray-500 mr-2" />}
                    <span className="font-semibold text-gray-700">{cat}</span>
                  </div>
                  <span className="font-bold text-red-600">{formatCurrency(data.total)}</span>
                </button>
                {expandedCategories[`expense_${cat}`] && (
                  <div className="mt-2 ml-6 space-y-1">
                    {data.items.map((item, i) => (
                      <div key={i} className="flex justify-between py-1 border-b border-gray-100">
                        <div className="flex items-center">
                          <span className="text-xs font-mono text-gray-500 w-16">{item.account_code || item.code}</span>
                          <span className="text-sm text-gray-600 ml-2">{item.name}</span>
                        </div>
                        <span className="text-sm text-red-600">{formatCurrency(item.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {Object.keys(expenseByCategory).length === 0 && (
              <p className="text-gray-500 text-center py-4">No expense transactions for this period</p>
            )}
            <div className="mt-4 pt-3 border-t border-gray-200 flex justify-between items-center">
              <span className="font-bold text-gray-800">TOTAL EXPENDITURE</span>
              <span className="text-xl font-bold text-red-600">{formatCurrency(totalExpenses)}</span>
            </div>
          </div>
        </div>

        <div className={`bg-white rounded-lg p-4 border ${netIncome >= 0 ? 'border-green-200' : 'border-red-200'}`}>
          <div className="flex justify-between items-center">
            <span className="text-lg font-semibold text-gray-700">NET {netIncome >= 0 ? 'SURPLUS' : 'DEFICIT'}</span>
            <span className={`text-2xl font-bold ${netIncome >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {formatCurrency(Math.abs(netIncome))}
            </span>
          </div>
        </div>
      </div>
    );
  };

  const renderBalanceSheet = () => {
    if (!statementData) return null;
    const { assets, liabilities, equity } = statementData;

    const normalizeItems = (block) => {
      if (!block) return [];
      if (Array.isArray(block)) return block;
      const out = [];
      ['items', 'accounts', 'current', 'fixed', 'other', 'longTerm'].forEach(k => {
        if (Array.isArray(block[k])) out.push(...block[k]);
      });
      return out;
    };

    const getAmount = (i) => Number(i.amount ?? i.balance ?? i.value ?? 0) || 0;
    const getCode = (i) => i.code ?? i.account_code ?? i.accountCode ?? '-';
    const getName = (i) => i.name ?? i.account_name ?? i.accountName ?? '-';
    const getCategory = (i, fallback) => i.category ?? i.account_category ?? fallback;

    const allAssets = normalizeItems(assets);
    const assetsByCategory = {};
    allAssets.forEach(a => {
      const cat = getCategory(a, 'Other Assets');
      if (!assetsByCategory[cat]) assetsByCategory[cat] = { total: 0, items: [] };
      assetsByCategory[cat].total += getAmount(a);
      assetsByCategory[cat].items.push(a);
    });

    const computedAssetsTotal = allAssets.reduce((s, a) => s + getAmount(a), 0);
    const totalAssets = Number(assets?.total ?? computedAssetsTotal) || computedAssetsTotal;

    const liabItems = normalizeItems(liabilities);
    const equityItems = normalizeItems(equity);
    const computedLiabTotal = liabItems.reduce((s, l) => s + getAmount(l), 0);
    const computedEquityTotal = equityItems.reduce((s, e) => s + getAmount(e), 0);
    const totalLiabilities = Number(liabilities?.total ?? computedLiabTotal) || computedLiabTotal;
    const totalEquity = Number(equity?.total ?? computedEquityTotal) || computedEquityTotal;
    const totalLiabilitiesEquity = totalLiabilities + totalEquity;
    const isBalanced = Math.abs(totalAssets - totalLiabilitiesEquity) < 0.01;

    return (
      <div className="space-y-6">
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 bg-blue-50 border-b border-blue-200">
            <h3 className="text-lg font-semibold text-blue-700">ASSETS</h3>
          </div>
          <div className="p-4">
            {Object.keys(assetsByCategory).length > 0 ? (
              Object.entries(assetsByCategory).map(([cat, data]) => (
                <div key={cat} className="mb-4">
                  <button onClick={() => toggleCategory(`asset_${cat}`)}
                    className="w-full flex items-center justify-between bg-gray-50 p-3 rounded-lg hover:bg-gray-100">
                    <div className="flex items-center">
                      {expandedCategories[`asset_${cat}`]
                        ? <ChevronDownIcon className="h-4 w-4 text-gray-500 mr-2" />
                        : <ChevronRightIcon className="h-4 w-4 text-gray-500 mr-2" />}
                      <span className="font-semibold text-gray-700">{cat}</span>
                    </div>
                    <span className="font-bold text-blue-600">{formatCurrency(data.total)}</span>
                  </button>
                  {expandedCategories[`asset_${cat}`] && (
                    <div className="mt-2 ml-6 space-y-1">
                      {data.items.map((item, i) => (
                        <div key={i} className="flex justify-between py-1 border-b border-gray-100">
                          <div className="flex items-center">
                            <span className="text-xs font-mono text-gray-500 w-16">{getCode(item)}</span>
                            <span className="text-sm text-gray-600 ml-2">{getName(item)}</span>
                          </div>
                          <span className="text-sm text-blue-600">{formatCurrency(getAmount(item))}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            ) : <p className="text-gray-500 text-center py-4">No assets found</p>}
            <div className="mt-4 pt-3 border-t border-gray-200 flex justify-between items-center">
              <span className="font-bold text-gray-800">TOTAL ASSETS</span>
              <span className="text-xl font-bold text-blue-700">{formatCurrency(totalAssets)}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 bg-orange-50 border-b border-orange-200">
            <h3 className="text-lg font-semibold text-orange-700">LIABILITIES</h3>
          </div>
          <div className="p-4">
            {liabItems.length > 0 ? (
              liabItems.map((item, i) => (
                <div key={i} className="flex justify-between items-center py-2 border-b border-gray-100">
                  <div className="flex items-center">
                    <span className="text-xs font-mono text-gray-500 w-16">{getCode(item)}</span>
                    <span className="text-sm text-gray-600 ml-2">{getName(item)}</span>
                  </div>
                  <span className="text-sm text-orange-600">{formatCurrency(getAmount(item))}</span>
                </div>
              ))
            ) : <p className="text-gray-500 text-center py-4">No liabilities found</p>}
            <div className="mt-4 pt-3 border-t border-gray-200 flex justify-between items-center">
              <span className="font-bold text-gray-800">TOTAL LIABILITIES</span>
              <span className="text-xl font-bold text-orange-700">{formatCurrency(totalLiabilities)}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 bg-purple-50 border-b border-purple-200">
            <h3 className="text-lg font-semibold text-purple-700">EQUITY</h3>
          </div>
          <div className="p-4">
            {equityItems.length > 0 ? (
              equityItems.map((item, i) => (
                <div key={i} className="flex justify-between items-center py-2 border-b border-gray-100">
                  <div className="flex items-center">
                    <span className="text-xs font-mono text-gray-500 w-16">{getCode(item)}</span>
                    <span className="text-sm text-gray-600 ml-2">{getName(item)}</span>
                  </div>
                  <span className="text-sm text-purple-600">{formatCurrency(getAmount(item))}</span>
                </div>
              ))
            ) : <p className="text-gray-500 text-center py-4">No equity found</p>}
            <div className="mt-4 pt-3 border-t border-gray-200 flex justify-between items-center">
              <span className="font-bold text-gray-800">TOTAL EQUITY</span>
              <span className="text-xl font-bold text-purple-700">{formatCurrency(totalEquity)}</span>
            </div>
          </div>
        </div>

        <div className={`rounded-lg p-4 border ${isBalanced ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium text-gray-700">Assets = Liabilities + Equity</span>
            <span className={`text-lg font-bold ${isBalanced ? 'text-green-600' : 'text-red-600'}`}>
              {formatCurrency(totalAssets)} = {formatCurrency(totalLiabilitiesEquity)} {isBalanced ? '✓' : '✗'}
            </span>
          </div>
          {!isBalanced && (
            <p className="text-xs text-red-600 mt-2">
              Difference: {formatCurrency(Math.abs(totalAssets - totalLiabilitiesEquity))} — check unposted entries, opening balances, or retained earnings computation.
            </p>
          )}
        </div>
      </div>
    );
  };

  const renderReceiptPayment = () => {
    if (!statementData) return null;
    const { openingBalances, receipts, payments, closingBalances } = statementData;
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-700">OPENING BALANCES</h3>
          </div>
          <div className="p-4 overflow-x-auto">
            <table className="min-w-full">
              <tbody>
                {(openingBalances?.items || openingBalances?.cashAccounts || []).map((item, i) => (
                  <tr key={i}>
                    <td className="px-4 py-2 text-sm text-gray-600">
                      {item.account_code || item.code} - {item.name} (Cash)
                    </td>
                    <td className="px-4 py-2 text-sm text-right text-gray-900">
                      {formatCurrency(item.amount ?? item.openingBalance ?? 0)}
                    </td>
                  </tr>
                ))}
                {(openingBalances?.bankAccounts || []).map((item, i) => (
                  <tr key={`bank-${i}`}>
                    <td className="px-4 py-2 text-sm text-gray-600">
                      {item.account_code || item.code} - {item.name} (Bank)
                    </td>
                    <td className="px-4 py-2 text-sm text-right text-gray-900">
                      {formatCurrency(item.amount ?? item.openingBalance ?? 0)}
                    </td>
                  </tr>
                ))}
                <tr className="bg-gray-100 font-bold">
                  <td className="px-4 py-3 text-sm">TOTAL OPENING BALANCE</td>
                  <td className="px-4 py-3 text-sm text-right">{formatCurrency(openingBalances?.total || 0)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {[{ title: 'RECEIPTS', color: 'green', block: receipts },
          { title: 'PAYMENTS', color: 'red', block: payments }].map(({ title, color, block }) => (
          <div key={title} className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className={`px-4 py-3 bg-${color}-50 border-b border-${color}-200`}>
              <h3 className={`text-lg font-semibold text-${color}-700`}>{title}</h3>
            </div>
            <div className="p-4 overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="px-4 py-2 text-left text-sm font-medium text-gray-500">Category</th>
                    <th className="px-4 py-2 text-left text-sm font-medium text-gray-500">Account</th>
                    <th className="px-4 py-2 text-right text-sm font-medium text-gray-500">Amount (GHS)</th>
                  </tr>
                </thead>
                <tbody>
                  {(block?.items || []).map((item, i) => (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-4 py-2 text-sm text-gray-600">
                        {item.contraAccount?.category || item.category || 'General'}
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-600">
                        {item.contraAccount
                          ? `${item.contraAccount.code} - ${item.contraAccount.name}`
                          : `${item.account_code || ''} - ${item.name || ''}`}
                      </td>
                      <td className={`px-4 py-2 text-sm text-right text-${color}-600`}>{formatCurrency(item.amount)}</td>
                    </tr>
                  ))}
                  <tr className={`bg-${color}-100 font-bold`}>
                    <td colSpan="2" className="px-4 py-3 text-sm">TOTAL {title}</td>
                    <td className={`px-4 py-3 text-sm text-right text-${color}-700`}>{formatCurrency(block?.total || 0)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ))}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <p className="text-sm text-blue-600 mb-1">Net Cash Flow</p>
            <p className="text-2xl font-bold text-blue-700">
              {formatCurrency((receipts?.total || 0) - (payments?.total || 0))}
            </p>
          </div>
          <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
            <p className="text-sm text-purple-600 mb-1">Closing Balance</p>
            <p className="text-2xl font-bold text-purple-700">{formatCurrency(closingBalances?.total || 0)}</p>
          </div>
        </div>
      </div>
    );
  };

  const renderCashFlow = () => {
    if (!statementData) return null;
    const { netIncrease, beginningCash, endingCash } = statementData;
    return (
      <div className="space-y-6">
        {[{ key: 'operating', label: 'CASH FLOW FROM OPERATING ACTIVITIES', color: 'blue' },
          { key: 'investing', label: 'CASH FLOW FROM INVESTING ACTIVITIES', color: 'purple' },
          { key: 'financing', label: 'CASH FLOW FROM FINANCING ACTIVITIES', color: 'orange' }].map(({ key, label, color }) => (
          <div key={key} className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className={`px-4 py-3 bg-${color}-50 border-b border-${color}-200`}>
              <h3 className={`text-lg font-semibold text-${color}-700`}>{label}</h3>
            </div>
            <div className="p-4">
              {(statementData[key]?.items || []).map((item, i) => (
                <div key={i} className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-sm text-gray-600">{item.description}</span>
                  <span className="text-sm text-gray-900">{formatCurrency(item.amount)}</span>
                </div>
              ))}
              <div className="mt-3 pt-2 border-t border-gray-200 flex justify-between items-center">
                <span className="font-semibold text-gray-800">
                  Net Cash from {key.charAt(0).toUpperCase() + key.slice(1)} Activities
                </span>
                <span className={`text-lg font-bold text-${color}-600`}>{formatCurrency(statementData[key]?.net || 0)}</span>
              </div>
            </div>
          </div>
        ))}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <p className="text-sm text-gray-600 mb-1">Beginning Cash</p>
            <p className="text-xl font-bold text-gray-900">{formatCurrency(beginningCash || 0)}</p>
          </div>
          <div className="bg-green-50 rounded-lg p-4 border border-green-200">
            <p className="text-sm text-green-600 mb-1">Net Increase/(Decrease)</p>
            <p className="text-xl font-bold text-green-700">{formatCurrency(netIncrease || 0)}</p>
          </div>
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <p className="text-sm text-blue-600 mb-1">Ending Cash</p>
            <p className="text-xl font-bold text-blue-700">{formatCurrency(endingCash || 0)}</p>
          </div>
        </div>
      </div>
    );
  };

  const renderStatement = () => {
    switch (activeStatement) {
      case 'trialBalance': return renderTrialBalance();
      case 'incomeStatement': return renderIncomeStatement();
      case 'balanceSheet': return renderBalanceSheet();
      case 'receiptPayment': return renderReceiptPayment();
      case 'cashFlow': return renderCashFlow();
      default: return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Financial Statements</h1>
            <p className="mt-2 text-sm text-gray-600">
              View and analyze your church's financial position
            </p>
          </div>
          <div className="mt-4 sm:mt-0 flex space-x-3">
            <button onClick={() => handleExport('csv')} disabled={exporting || !statementData}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50">
              <DocumentArrowDownIcon className="h-5 w-5 mr-2" />
              {exporting ? 'Exporting...' : 'Export CSV'}
            </button>
            <button onClick={fetchStatementData} disabled={loading}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
              <ArrowPathIcon className={`h-5 w-5 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6 p-4">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
            {statements.map((stmt) => {
              const Icon = stmt.icon;
              return (
                <button key={stmt.id} onClick={() => setActiveStatement(stmt.id)}
                  className={`p-3 rounded-lg text-center transition-colors ${
                    activeStatement === stmt.id
                      ? `bg-${stmt.color}-100 border-2 border-${stmt.color}-300`
                      : 'bg-gray-50 hover:bg-gray-100 border-2 border-transparent'
                  }`}>
                  <Icon className={`h-6 w-6 mx-auto mb-1 text-${stmt.color}-600`} />
                  <span className={`text-xs font-medium text-${stmt.color}-700`}>{stmt.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6 p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {activeStatement !== 'trialBalance' && activeStatement !== 'balanceSheet' ? (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                  <input type="date" value={dateRange.startDate}
                    onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
                    className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-[rgb(31,178,86)] focus:border-[rgb(31,178,86)] sm:text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                  <input type="date" value={dateRange.endDate}
                    onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
                    className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-[rgb(31,178,86)] focus:border-[rgb(31,178,86)] sm:text-sm" />
                </div>
              </>
            ) : (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">As at Date</label>
                <input type="date" value={dateRange.asAt}
                  onChange={(e) => setDateRange({ ...dateRange, asAt: e.target.value })}
                  className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-[rgb(31,178,86)] focus:border-[rgb(31,178,86)] sm:text-sm" />
              </div>
            )}
            <div className="flex items-end">
              <button onClick={fetchStatementData}
                className="px-4 py-2 bg-[rgb(31,178,86)] text-white rounded-lg hover:bg-[rgb(25,142,69)] text-sm font-medium">
                Generate Statement
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-xl shadow-sm p-12"><LoadingSpinner /></div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        ) : statementData ? (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="mb-6 pb-4 border-b border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900">
                {statements.find(s => s.id === activeStatement)?.name}
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                {activeStatement === 'trialBalance' && `As at ${formatDate(dateRange.asAt)}`}
                {activeStatement === 'balanceSheet' && `As at ${formatDate(dateRange.asAt)}`}
                {(activeStatement === 'incomeStatement' || activeStatement === 'receiptPayment' || activeStatement === 'cashFlow') &&
                  `For the period ${formatDate(dateRange.startDate)} to ${formatDate(dateRange.endDate)}`}
              </p>
            </div>
            {renderStatement()}
          </motion.div>
        ) : null}
      </div>
    </div>
  );
};

export default FinancialStatements;