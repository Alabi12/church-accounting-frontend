// pages/Accountant/ChartOfAccounts.jsx
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { PlusIcon, PencilIcon, EyeIcon, TrashIcon } from '@heroicons/react/24/outline';
import LoadingSpinner from '../../components/common/LoadingSpinner';

function ChartOfAccounts() {
  const navigate = useNavigate();
  const [selectedType, setSelectedType] = useState('all');
  
  // Using default query function - queryKey[0] is the endpoint
  // This will call: api.get('/accounting/chart-of-accounts')
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['/accounting/chart-of-accounts'],
  });
  
  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner />
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 m-4">
        <p className="text-red-700">Error loading chart of accounts: {error.message}</p>
        <button 
          onClick={() => refetch()}
          className="mt-2 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    );
  }
  
  const accounts = data?.chart_of_accounts || {};
  
  // Filter accounts by type if needed
  const filteredAccounts = selectedType === 'all' 
    ? accounts 
    : { [selectedType]: accounts[selectedType] || [] };
  
  const accountTypes = {
    ASSET: { name: 'Assets', icon: '💰', color: 'blue' },
    LIABILITY: { name: 'Liabilities', icon: '📋', color: 'orange' },
    EQUITY: { name: 'Equity', icon: '⚖️', color: 'purple' },
    REVENUE: { name: 'Revenue', icon: '📈', color: 'green' },
    EXPENSE: { name: 'Expenses', icon: '📉', color: 'red' },
  };
  
  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Chart of Accounts</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage your church's chart of accounts for proper financial tracking
          </p>
        </div>
        <button
          onClick={() => navigate('/accountant/chart-of-accounts/new')}
          className="flex items-center px-4 py-2 bg-[rgb(31,178,86)] text-white rounded-lg hover:bg-[rgb(25,142,69)] transition-colors"
        >
          <PlusIcon className="h-5 w-5 mr-2" />
          Add Account
        </button>
      </div>
      
      {/* Filter Tabs */}
      <div className="mb-6 border-b border-gray-200">
        <nav className="flex space-x-4">
          <button
            onClick={() => setSelectedType('all')}
            className={`px-3 py-2 text-sm font-medium rounded-t-lg ${
              selectedType === 'all'
                ? 'text-[rgb(31,178,86)] border-b-2 border-[rgb(31,178,86)]'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            All Accounts
          </button>
          {Object.entries(accountTypes).map(([type, info]) => (
            <button
              key={type}
              onClick={() => setSelectedType(type)}
              className={`px-3 py-2 text-sm font-medium rounded-t-lg ${
                selectedType === type
                  ? 'text-[rgb(31,178,86)] border-b-2 border-[rgb(31,178,86)]'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {info.name}
            </button>
          ))}
        </nav>
      </div>
      
      {/* Accounts Display */}
      {Object.entries(filteredAccounts).map(([type, typeAccounts]) => {
        const typeInfo = accountTypes[type] || { name: type, icon: '📁', color: 'gray' };
        
        if (!typeAccounts || typeAccounts.length === 0) return null;
        
        return (
          <div key={type} className="mb-8">
            <div className={`flex items-center mb-4`}>
              <span className="text-2xl mr-2">{typeInfo.icon}</span>
              <h2 className={`text-xl font-semibold text-${typeInfo.color}-700`}>
                {typeInfo.name}
              </h2>
              <span className="ml-2 text-sm text-gray-500">
                ({typeAccounts.length} accounts)
              </span>
            </div>
            
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Account Code
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Account Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Category
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Balance
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {typeAccounts.map((account) => (
                    <tr key={account.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                        {account.code}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {account.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {account.category || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium">
                        <span className={account.balance >= 0 ? 'text-green-600' : 'text-red-600'}>
                          GHS {Math.abs(account.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => navigate(`/accountant/chart-of-accounts/${account.id}`)}
                          className="text-blue-600 hover:text-blue-900 mr-3"
                          title="View"
                        >
                          <EyeIcon className="h-5 w-5" />
                        </button>
                        <button
                          onClick={() => navigate(`/accountant/chart-of-accounts/edit/${account.id}`)}
                          className="text-green-600 hover:text-green-900 mr-3"
                          title="Edit"
                        >
                          <PencilIcon className="h-5 w-5" />
                        </button>
                        <button
                          className="text-red-600 hover:text-red-900"
                          title="Delete"
                          onClick={() => {
                            if (window.confirm(`Are you sure you want to delete account "${account.name}"?`)) {
                              // Handle delete
                            }
                          }}
                        >
                          <TrashIcon className="h-5 w-5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
      
      {Object.keys(filteredAccounts).length === 0 && (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <p className="text-gray-500">No accounts found for this category.</p>
          <button
            onClick={() => navigate('/accountant/chart-of-accounts/new')}
            className="mt-4 px-4 py-2 bg-[rgb(31,178,86)] text-white rounded-lg hover:bg-[rgb(25,142,69)]"
          >
            Create First Account
          </button>
        </div>
      )}
    </div>
  );
}

export default ChartOfAccounts;