// pages/Accountant/FinancialStatements.jsx
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  DocumentTextIcon,
  ArrowPathIcon,
  DocumentArrowDownIcon,
  CalendarIcon,
  BanknotesIcon,
  CurrencyDollarIcon,
  ScaleIcon,
  BriefcaseIcon,
  BuildingOfficeIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  CreditCardIcon,
  ClockIcon,
  UserGroupIcon,
  ReceiptPercentIcon,
} from '@heroicons/react/24/outline';
import { accountantService } from '../../services/accountant';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatCurrency, formatDate } from '../../utils/formatters';
import toast from 'react-hot-toast';

const FinancialStatements = () => {
  const [loading, setLoading] = useState(false);
  const [activeStatement, setActiveStatement] = useState('trialBalance');
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    asAt: new Date().toISOString().split('T')[0]
  });
  const [statementData, setStatementData] = useState(null);
  const [error, setError] = useState(null);

  const statements = [
    { id: 'trialBalance', name: 'Trial Balance', icon: ScaleIcon, color: 'purple' },
    { id: 'incomeStatement', name: 'Income & Expenditure', icon: ArrowTrendingUpIcon, color: 'green' },
    { id: 'balanceSheet', name: 'Balance Sheet', icon: BanknotesIcon, color: 'blue' },
    { id: 'receiptPayment', name: 'Receipt & Payment', icon: CreditCardIcon, color: 'orange' },
    { id: 'cashFlow', name: 'Cash Flow Statement', icon: CurrencyDollarIcon, color: 'cyan' },
    { id: 'payrollSummary', name: 'Payroll Summary', icon: UserGroupIcon, color: 'indigo' },
    { id: 'payrollTax', name: 'Payroll Tax Report', icon: ReceiptPercentIcon, color: 'red' },
  ];

  useEffect(() => {
    fetchStatementData();
  }, [activeStatement, dateRange]);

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
        case 'payrollSummary':
          data = await accountantService.getPayrollSummary(dateRange.startDate, dateRange.endDate);
          break;
        case 'payrollTax':
          data = await accountantService.getPayrollTaxReport(dateRange.startDate, dateRange.endDate);
          break;
        default:
          return;
      }
      
      console.log(`📊 ${activeStatement} data:`, data);
      setStatementData(data);
    } catch (error) {
      console.error('Error fetching statement:', error);
      setError(error.response?.data?.message || error.message || 'Failed to load financial statement');
      toast.error('Failed to load financial statement');
      setStatementData(null);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      if (!statementData) {
        toast.error('No data to export');
        return;
      }
      
      toast.loading('Exporting...', { id: 'export' });
      
      let exportData;
      let filename;
      
      switch (activeStatement) {
        case 'trialBalance':
          exportData = statementData.accounts;
          filename = `trial_balance_${dateRange.asAt}.csv`;
          break;
        case 'incomeStatement':
          exportData = {
            revenue: statementData.revenue,
            expenses: statementData.expenses,
            net_income: statementData.net_income
          };
          filename = `income_statement_${dateRange.startDate}_to_${dateRange.endDate}.csv`;
          break;
        case 'balanceSheet':
          exportData = {
            assets: statementData.assets,
            liabilities: statementData.liabilities,
            equity: statementData.equity
          };
          filename = `balance_sheet_${dateRange.asAt}.csv`;
          break;
        case 'payrollSummary':
          exportData = statementData.payroll_runs;
          filename = `payroll_summary_${dateRange.startDate}_to_${dateRange.endDate}.csv`;
          break;
        case 'payrollTax':
          exportData = statementData.employee_tax_summary;
          filename = `payroll_tax_${dateRange.startDate}_to_${dateRange.endDate}.csv`;
          break;
        default:
          exportData = statementData;
          filename = `${activeStatement}_export.csv`;
      }
      
      accountantService.exportToCSV(exportData, filename);
      toast.success('Export successful!', { id: 'export' });
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Failed to export', { id: 'export' });
    }
  };

  const getTypeIcon = (type) => {
    switch(type?.toUpperCase()) {
      case 'ASSET': return <BanknotesIcon className="h-4 w-4 text-blue-600" />;
      case 'LIABILITY': return <BriefcaseIcon className="h-4 w-4 text-orange-600" />;
      case 'EQUITY': return <ScaleIcon className="h-4 w-4 text-purple-600" />;
      case 'REVENUE': return <ArrowTrendingUpIcon className="h-4 w-4 text-green-600" />;
      case 'EXPENSE': return <ArrowTrendingDownIcon className="h-4 w-4 text-red-600" />;
      default: return <DocumentTextIcon className="h-4 w-4 text-gray-600" />;
    }
  };

  const renderTrialBalance = () => {
    if (!statementData?.accounts) {
      return (
        <div className="text-center py-12 text-gray-500">
          No trial balance data available for {formatDate(dateRange.asAt)}
        </div>
      );
    }
    
    const { accounts, totalDebits, totalCredits, isBalanced } = statementData;
    
    const grouped = accounts.reduce((acc, account) => {
      const type = account.type || 'OTHER';
      if (!acc[type]) acc[type] = [];
      acc[type].push(account);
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

        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Account Code</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Account Name</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Debit (GHS)</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Credit (GHS)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {Object.entries(grouped).map(([type, accounts]) => (
                  <React.Fragment key={type}>
                    <tr className="bg-gray-100">
                      <td colSpan="4" className="px-4 py-2 text-sm font-semibold text-gray-700">
                        <div className="flex items-center">
                          {getTypeIcon(type)}
                          <span className="ml-2">{type} ACCOUNTS</span>
                        </div>
                      </td>
                    </tr>
                    
                    {accounts.map((account, idx) => (
                      <tr key={idx} className="hover:bg-gray-50">
                        <td className="px-4 py-2 text-sm font-mono text-gray-600">{account.code}</td>
                        <td className="px-4 py-2 text-sm text-gray-900">{account.name}</td>
                        <td className="px-4 py-2 text-sm text-right text-green-600">
                          {account.debit ? formatCurrency(account.debit) : '-'}
                        </td>
                        <td className="px-4 py-2 text-sm text-right text-red-600">
                          {account.credit ? formatCurrency(account.credit) : '-'}
                        </td>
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
      </div>
    );
  };

  const renderIncomeStatement = () => {
    if (!statementData) {
      return (
        <div className="text-center py-12 text-gray-500">
          No income statement data available for {formatDate(dateRange.startDate)} to {formatDate(dateRange.endDate)}
        </div>
      );
    }
    
    const { revenue, expenses, net_income } = statementData;
    
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 bg-green-50 border-b border-green-200">
            <h3 className="text-lg font-semibold text-green-700">INCOME</h3>
          </div>
          <div className="p-4">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <tbody className="divide-y divide-gray-200">
                  {revenue?.items?.map((item, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="px-4 py-2 text-sm text-gray-600">{item.name}</td>
                      <td className="px-4 py-2 text-sm text-right text-green-600">
                        {formatCurrency(item.amount)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-green-100 font-bold">
                    <td className="px-4 py-3 text-sm">TOTAL INCOME</td>
                    <td className="px-4 py-3 text-sm text-right text-green-700">
                      {formatCurrency(revenue?.total || 0)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 bg-red-50 border-b border-red-200">
            <h3 className="text-lg font-semibold text-red-700">EXPENDITURE</h3>
          </div>
          <div className="p-4">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <tbody className="divide-y divide-gray-200">
                  {expenses?.items?.map((item, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="px-4 py-2 text-sm text-gray-600">{item.name}</td>
                      <td className="px-4 py-2 text-sm text-right text-red-600">
                        {formatCurrency(item.amount)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-red-100 font-bold">
                    <td className="px-4 py-3 text-sm">TOTAL EXPENDITURE</td>
                    <td className="px-4 py-3 text-sm text-right text-red-700">
                      {formatCurrency(expenses?.total || 0)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className={`bg-white rounded-lg p-4 border ${net_income >= 0 ? 'border-green-200' : 'border-red-200'}`}>
          <div className="flex justify-between items-center">
            <span className="text-lg font-semibold text-gray-700">NET {net_income >= 0 ? 'SURPLUS' : 'DEFICIT'}</span>
            <span className={`text-2xl font-bold ${net_income >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {formatCurrency(Math.abs(net_income))}
            </span>
          </div>
        </div>
      </div>
    );
  };

  const renderBalanceSheet = () => {
    if (!statementData) {
      return (
        <div className="text-center py-12 text-gray-500">
          No balance sheet data available as at {formatDate(dateRange.asAt)}
        </div>
      );
    }
    
    const { assets, liabilities, equity } = statementData;
    const totalLiabilitiesEquity = (liabilities?.total || 0) + (equity?.total || 0);
    
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 bg-blue-50 border-b border-blue-200">
            <h3 className="text-lg font-semibold text-blue-700">ASSETS</h3>
          </div>
          <div className="p-4">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <tbody>
                  {assets?.items?.map((item, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="px-4 py-2 text-sm text-gray-600">{item.name}</td>
                      <td className="px-4 py-2 text-sm text-right text-blue-600">
                        {formatCurrency(item.amount)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-blue-100 font-bold">
                    <td className="px-4 py-3 text-sm">TOTAL ASSETS</td>
                    <td className="px-4 py-3 text-sm text-right text-blue-700">
                      {formatCurrency(assets?.total || 0)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 bg-orange-50 border-b border-orange-200">
            <h3 className="text-lg font-semibold text-orange-700">LIABILITIES</h3>
          </div>
          <div className="p-4">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <tbody>
                  {liabilities?.items?.map((item, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="px-4 py-2 text-sm text-gray-600">{item.name}</td>
                      <td className="px-4 py-2 text-sm text-right text-orange-600">
                        {formatCurrency(item.amount)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-orange-100 font-bold">
                    <td className="px-4 py-3 text-sm">TOTAL LIABILITIES</td>
                    <td className="px-4 py-3 text-sm text-right text-orange-700">
                      {formatCurrency(liabilities?.total || 0)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 bg-purple-50 border-b border-purple-200">
            <h3 className="text-lg font-semibold text-purple-700">EQUITY</h3>
          </div>
          <div className="p-4">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <tbody>
                  {equity?.items?.map((item, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="px-4 py-2 text-sm text-gray-600">{item.name}</td>
                      <td className="px-4 py-2 text-sm text-right text-purple-600">
                        {formatCurrency(item.amount)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-purple-100 font-bold">
                    <td className="px-4 py-3 text-sm">TOTAL EQUITY</td>
                    <td className="px-4 py-3 text-sm text-right text-purple-700">
                      {formatCurrency(equity?.total || 0)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium text-gray-700">Assets = Liabilities + Equity</span>
            <span className={`text-lg font-bold ${Math.abs(assets?.total - totalLiabilitiesEquity) < 0.01 ? 'text-green-600' : 'text-red-600'}`}>
              {formatCurrency(assets?.total || 0)} = {formatCurrency(totalLiabilitiesEquity)}
            </span>
          </div>
        </div>
      </div>
    );
  };

  const renderReceiptPayment = () => {
    if (!statementData) {
      return (
        <div className="text-center py-12 text-gray-500">
          No receipt & payment data available for {formatDate(dateRange.startDate)} to {formatDate(dateRange.endDate)}
        </div>
      );
    }
    
    const { receipts, payments, net_cash_flow, closing_balance } = statementData;
    
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 bg-green-50 border-b border-green-200">
            <h3 className="text-lg font-semibold text-green-700">RECEIPTS</h3>
          </div>
          <div className="p-4">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <tbody>
                  {receipts?.items?.map((item, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="px-4 py-2 text-sm text-gray-600">{item.date} - {item.description}</td>
                      <td className="px-4 py-2 text-sm text-right text-green-600">
                        {formatCurrency(item.amount)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-green-100 font-bold">
                    <td className="px-4 py-3 text-sm">TOTAL RECEIPTS</td>
                    <td className="px-4 py-3 text-sm text-right text-green-700">
                      {formatCurrency(receipts?.total || 0)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 bg-red-50 border-b border-red-200">
            <h3 className="text-lg font-semibold text-red-700">PAYMENTS</h3>
          </div>
          <div className="p-4">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <tbody>
                  {payments?.items?.map((item, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="px-4 py-2 text-sm text-gray-600">{item.date} - {item.description}</td>
                      <td className="px-4 py-2 text-sm text-right text-red-600">
                        {formatCurrency(item.amount)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-red-100 font-bold">
                    <td className="px-4 py-3 text-sm">TOTAL PAYMENTS</td>
                    <td className="px-4 py-3 text-sm text-right text-red-700">
                      {formatCurrency(payments?.total || 0)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <p className="text-sm text-blue-600 mb-1">Net Cash Flow</p>
            <p className="text-2xl font-bold text-blue-700">
              {formatCurrency(net_cash_flow || 0)}
            </p>
          </div>
          <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
            <p className="text-sm text-purple-600 mb-1">Closing Balance</p>
            <p className="text-2xl font-bold text-purple-700">
              {formatCurrency(closing_balance || 0)}
            </p>
          </div>
        </div>
      </div>
    );
  };

  const renderCashFlow = () => {
    if (!statementData) {
      return (
        <div className="text-center py-12 text-gray-500">
          No cash flow data available for {formatDate(dateRange.startDate)} to {formatDate(dateRange.endDate)}
        </div>
      );
    }
    
    const { operating, investing, financing, net_increase, beginning_cash, ending_cash } = statementData;
    
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 bg-blue-50 border-b border-blue-200">
            <h3 className="text-lg font-semibold text-blue-700">CASH FLOW FROM OPERATING ACTIVITIES</h3>
          </div>
          <div className="p-4">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <tbody>
                  {operating?.items?.map((item, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="px-4 py-2 text-sm text-gray-600">{item.description}</td>
                      <td className="px-4 py-2 text-sm text-right text-gray-900">
                        {formatCurrency(item.amount)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-blue-100 font-bold">
                    <td className="px-4 py-3 text-sm">Net Cash from Operating Activities</td>
                    <td className="px-4 py-3 text-sm text-right text-blue-700">
                      {formatCurrency(operating?.net || 0)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 bg-purple-50 border-b border-purple-200">
            <h3 className="text-lg font-semibold text-purple-700">CASH FLOW FROM INVESTING ACTIVITIES</h3>
          </div>
          <div className="p-4">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <tbody>
                  {investing?.items?.map((item, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="px-4 py-2 text-sm text-gray-600">{item.description}</td>
                      <td className="px-4 py-2 text-sm text-right text-gray-900">
                        {formatCurrency(item.amount)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-purple-100 font-bold">
                    <td className="px-4 py-3 text-sm">Net Cash from Investing Activities</td>
                    <td className="px-4 py-3 text-sm text-right text-purple-700">
                      {formatCurrency(investing?.net || 0)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 bg-orange-50 border-b border-orange-200">
            <h3 className="text-lg font-semibold text-orange-700">CASH FLOW FROM FINANCING ACTIVITIES</h3>
          </div>
          <div className="p-4">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <tbody>
                  {financing?.items?.map((item, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="px-4 py-2 text-sm text-gray-600">{item.description}</td>
                      <td className="px-4 py-2 text-sm text-right text-gray-900">
                        {formatCurrency(item.amount)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-orange-100 font-bold">
                    <td className="px-4 py-3 text-sm">Net Cash from Financing Activities</td>
                    <td className="px-4 py-3 text-sm text-right text-orange-700">
                      {formatCurrency(financing?.net || 0)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <p className="text-sm text-gray-600 mb-1">Beginning Cash</p>
            <p className="text-xl font-bold text-gray-900">{formatCurrency(beginning_cash || 0)}</p>
          </div>
          <div className="bg-green-50 rounded-lg p-4 border border-green-200">
            <p className="text-sm text-green-600 mb-1">Net Increase/(Decrease)</p>
            <p className="text-xl font-bold text-green-700">{formatCurrency(net_increase || 0)}</p>
          </div>
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <p className="text-sm text-blue-600 mb-1">Ending Cash</p>
            <p className="text-xl font-bold text-blue-700">{formatCurrency(ending_cash || 0)}</p>
          </div>
        </div>
      </div>
    );
  };

  const renderPayrollSummary = () => {
    if (!statementData || !statementData.payroll_runs || statementData.payroll_runs.length === 0) {
      return (
        <div className="text-center py-12 text-gray-500">
          No payroll data available for {formatDate(dateRange.startDate)} to {formatDate(dateRange.endDate)}
        </div>
      );
    }
    
    const { payroll_runs, total_employees, total_gross, total_deductions, total_net, total_tax } = statementData;
    
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-indigo-50 rounded-lg p-4 border border-indigo-200">
            <p className="text-sm text-indigo-600 mb-1">Total Employees</p>
            <p className="text-2xl font-bold text-indigo-700">{total_employees || 0}</p>
          </div>
          <div className="bg-green-50 rounded-lg p-4 border border-green-200">
            <p className="text-sm text-green-600 mb-1">Total Gross Pay</p>
            <p className="text-2xl font-bold text-green-700">{formatCurrency(total_gross || 0)}</p>
          </div>
          <div className="bg-red-50 rounded-lg p-4 border border-red-200">
            <p className="text-sm text-red-600 mb-1">Total Deductions</p>
            <p className="text-2xl font-bold text-red-700">{formatCurrency(total_deductions || 0)}</p>
          </div>
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <p className="text-sm text-blue-600 mb-1">Total Net Pay</p>
            <p className="text-2xl font-bold text-blue-700">{formatCurrency(total_net || 0)}</p>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-4 py-3 bg-indigo-50 border-b border-indigo-200">
            <h3 className="text-lg font-semibold text-indigo-700">Payroll Runs</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Run Number</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Period</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Gross Pay</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Deductions</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Net Pay</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {payroll_runs.map((run, idx) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-mono text-gray-600">{run.run_number}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {formatDate(run.period_start)} - {formatDate(run.period_end)}
                    </td>
                    <td className="px-4 py-3 text-sm text-right text-green-600">
                      {formatCurrency(run.total_gross)}
                    </td>
                    <td className="px-4 py-3 text-sm text-right text-red-600">
                      {formatCurrency(run.total_deductions)}
                    </td>
                    <td className="px-4 py-3 text-sm text-right text-blue-600 font-medium">
                      {formatCurrency(run.total_net)}
                    </td>
                    <td className="px-4 py-3 text-sm text-center">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        run.status === 'posted' ? 'bg-green-100 text-green-800' :
                        run.status === 'approved' ? 'bg-blue-100 text-blue-800' :
                        run.status === 'draft' ? 'bg-gray-100 text-gray-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {run.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-gray-50 font-bold">
                <tr>
                  <td colSpan="2" className="px-4 py-3 text-sm text-right">TOTALS</td>
                  <td className="px-4 py-3 text-sm text-right text-green-700">{formatCurrency(total_gross || 0)}</td>
                  <td className="px-4 py-3 text-sm text-right text-red-700">{formatCurrency(total_deductions || 0)}</td>
                  <td className="px-4 py-3 text-sm text-right text-blue-700">{formatCurrency(total_net || 0)}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderPayrollTax = () => {
    if (!statementData) {
      return (
        <div className="text-center py-12 text-gray-500">
          No payroll tax data available for {formatDate(dateRange.startDate)} to {formatDate(dateRange.endDate)}
        </div>
      );
    }
    
    const { total_paye, total_ssnit, total_provident_fund, withholding_tax, employee_tax_summary } = statementData;
    
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-red-50 rounded-lg p-4 border border-red-200">
            <p className="text-sm text-red-600 mb-1">Total PAYE Tax</p>
            <p className="text-2xl font-bold text-red-700">{formatCurrency(total_paye || 0)}</p>
          </div>
          <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
            <p className="text-sm text-orange-600 mb-1">Total SSNIT</p>
            <p className="text-2xl font-bold text-orange-700">{formatCurrency(total_ssnit || 0)}</p>
          </div>
          <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
            <p className="text-sm text-purple-600 mb-1">Provident Fund</p>
            <p className="text-2xl font-bold text-purple-700">{formatCurrency(total_provident_fund || 0)}</p>
          </div>
          <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200">
            <p className="text-sm text-yellow-600 mb-1">Withholding Tax</p>
            <p className="text-2xl font-bold text-yellow-700">{formatCurrency(withholding_tax || 0)}</p>
          </div>
        </div>

        {employee_tax_summary && employee_tax_summary.length > 0 && (
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-700">Employee Tax Summary</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Employee</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Gross Pay</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">PAYE</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">SSNIT</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Net Pay</th>
                   </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {employee_tax_summary.map((emp, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-900">{emp.employee_name}</td>
                      <td className="px-4 py-3 text-sm text-right text-green-600">{formatCurrency(emp.gross_pay)}</td>
                      <td className="px-4 py-3 text-sm text-right text-red-600">{formatCurrency(emp.paye)}</td>
                      <td className="px-4 py-3 text-sm text-right text-orange-600">{formatCurrency(emp.ssnit)}</td>
                      <td className="px-4 py-3 text-sm text-right text-blue-600 font-medium">{formatCurrency(emp.net_pay)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderStatement = () => {
    switch (activeStatement) {
      case 'trialBalance':
        return renderTrialBalance();
      case 'incomeStatement':
        return renderIncomeStatement();
      case 'balanceSheet':
        return renderBalanceSheet();
      case 'receiptPayment':
        return renderReceiptPayment();
      case 'cashFlow':
        return renderCashFlow();
      case 'payrollSummary':
        return renderPayrollSummary();
      case 'payrollTax':
        return renderPayrollTax();
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Financial Statements</h1>
            <p className="mt-2 text-sm text-gray-600">
              View and analyze your church's financial position including payroll reports
            </p>
          </div>
          <div className="mt-4 sm:mt-0 flex space-x-3">
            <button
              onClick={handleExport}
              disabled={!statementData}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
            >
              <DocumentArrowDownIcon className="h-5 w-5 mr-2" />
              Export CSV
            </button>
            <button
              onClick={fetchStatementData}
              disabled={loading}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              <ArrowPathIcon className={`h-5 w-5 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6 p-4">
          <div className="grid grid-cols-2 md:grid-cols-7 gap-2">
            {statements.map((stmt) => {
              const Icon = stmt.icon;
              const colorClass = {
                purple: 'bg-purple-100 border-purple-300 text-purple-700',
                green: 'bg-green-100 border-green-300 text-green-700',
                blue: 'bg-blue-100 border-blue-300 text-blue-700',
                orange: 'bg-orange-100 border-orange-300 text-orange-700',
                cyan: 'bg-cyan-100 border-cyan-300 text-cyan-700',
                indigo: 'bg-indigo-100 border-indigo-300 text-indigo-700',
                red: 'bg-red-100 border-red-300 text-red-700',
              };
              return (
                <button
                  key={stmt.id}
                  onClick={() => setActiveStatement(stmt.id)}
                  className={`p-3 rounded-lg text-center transition-colors ${
                    activeStatement === stmt.id
                      ? colorClass[stmt.color]
                      : 'bg-gray-50 hover:bg-gray-100 border-2 border-transparent'
                  }`}
                >
                  <Icon className={`h-6 w-6 mx-auto mb-1 text-${stmt.color}-600`} />
                  <span className={`text-xs font-medium text-${stmt.color}-700`}>
                    {stmt.name}
                  </span>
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
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={dateRange.startDate}
                    onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
                    className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-[rgb(31,178,86)] focus:border-[rgb(31,178,86)] sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={dateRange.endDate}
                    onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
                    className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-[rgb(31,178,86)] focus:border-[rgb(31,178,86)] sm:text-sm"
                  />
                </div>
              </>
            ) : (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  As at Date
                </label>
                <input
                  type="date"
                  value={dateRange.asAt}
                  onChange={(e) => setDateRange({ ...dateRange, asAt: e.target.value })}
                  className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-[rgb(31,178,86)] focus:border-[rgb(31,178,86)] sm:text-sm"
                />
              </div>
            )}
            <div className="flex items-end">
              <button
                onClick={fetchStatementData}
                className="px-4 py-2 bg-[rgb(31,178,86)] text-white rounded-lg hover:bg-[rgb(25,142,69)] text-sm font-medium"
              >
                Generate Statement
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-xl shadow-sm p-12">
            <LoadingSpinner />
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        ) : statementData ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl shadow-sm border border-gray-200 p-6"
          >
            <div className="mb-6 pb-4 border-b border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900">
                {statements.find(s => s.id === activeStatement)?.name}
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                {activeStatement === 'trialBalance' && `As at ${formatDate(dateRange.asAt)}`}
                {activeStatement === 'balanceSheet' && `As at ${formatDate(dateRange.asAt)}`}
                {(activeStatement === 'incomeStatement' || activeStatement === 'receiptPayment' || activeStatement === 'cashFlow' || activeStatement === 'payrollSummary' || activeStatement === 'payrollTax') && 
                  `For the period ${formatDate(dateRange.startDate)} to ${formatDate(dateRange.endDate)}`}
              </p>
            </div>

            {renderStatement()}
          </motion.div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <p className="text-gray-500">Select a statement and date range to view financial data</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default FinancialStatements;