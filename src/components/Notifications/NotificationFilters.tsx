import React, { useState } from 'react';
import { Search, Filter, Calendar, X } from 'lucide-react';
import { notificationService } from '@/api/notificationService';
import { cn } from '@/lib/utils';

interface NotificationFiltersProps {
  filters: {
    isRead?: boolean;
    type?: string;
    startDate?: string;
    endDate?: string;
    search?: string;
  };
  onFiltersChange: (filters: any) => void;
  onClearFilters: () => void;
}

const NOTIFICATION_TYPES = [
  { value: '', label: 'All Types' },
  { value: 'WELCOME', label: 'Welcome' },
  { value: 'USER_CREATED', label: 'User Created' },
  { value: 'USER_UPDATED', label: 'User Updated' },
  { value: 'USER_ROLES_UPDATED', label: 'Roles Updated' },
  { value: 'DEPARTMENT_HEAD_UPDATED', label: 'Department Head' },
  { value: 'ROLE_CREATED', label: 'Role Created' },
  { value: 'ROLE_UPDATED', label: 'Role Updated' },
  { value: 'ROLE_DELETED', label: 'Role Deleted' },
  { value: 'PROFILE_COMPLETED', label: 'Profile Completed' },
  { value: 'DEPARTMENT_CREATED', label: 'Department Created' },
  { value: 'DOCUMENT_UPDATED', label: 'Document Updated' },
  { value: 'CHANGE_REQUEST_HOD', label: 'Change Request' },
  { value: 'CHANGE_REQUEST', label: 'Change Request' },
  { value: 'HOD_APPROVAL_PENDING', label: 'Approval Pending' },
  { value: 'HOD_APPROVED', label: 'Approved' },
  { value: 'CHANGE_REQUEST_REJECTED', label: 'Rejected' },
  { value: 'CHANGE_REQUEST_APPROVED', label: 'Approved' },
  { value: 'CHANGE_REQUEST_VERIFIED', label: 'Verified' },
  { value: 'VERIFICATION_DECLINED', label: 'Verification Declined' },
  { value: 'GENERAL_AUDIT_NOTIFICATION', label: 'Audit Notification' },
];

const READ_STATUS_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'false', label: 'Unread' },
  { value: 'true', label: 'Read' },
];

export const NotificationFilters: React.FC<NotificationFiltersProps> = ({
  filters,
  onFiltersChange,
  onClearFilters,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const handleFilterChange = (key: string, value: string | boolean) => {
    onFiltersChange({
      ...filters,
      [key]: value === '' ? undefined : value,
    });
  };

  const hasActiveFilters = Object.values(filters).some(value => value !== undefined && value !== '');

  return (
    <div className="bg-white dark:bg-dark-2 rounded-lg border border-gray-200 dark:border-dark-4 p-4 mb-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          <h3 className="font-semibold text-gray-900 dark:text-white">Filters</h3>
        </div>
        
        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <button
              onClick={onClearFilters}
              className="flex items-center gap-1 px-3 py-1 text-sm text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 transition-colors"
            >
              <X className="w-4 h-4" />
              Clear All
            </button>
          )}
          
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1 px-3 py-1 text-sm text-gray-600 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300 transition-colors"
          >
            {isExpanded ? 'Hide' : 'Show'} Advanced
          </button>
        </div>
      </div>

      {/* Basic Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search notifications..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-dark-4 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-dark-3 dark:text-white"
          />
        </div>

        {/* Type Filter */}
        <select
          value={filters.type || ''}
          onChange={(e) => handleFilterChange('type', e.target.value)}
          className="px-3 py-2 border border-gray-300 dark:border-dark-4 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-dark-3 dark:text-white"
        >
          {NOTIFICATION_TYPES.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>

        {/* Read Status */}
        <select
          value={filters.isRead?.toString() || ''}
          onChange={(e) => handleFilterChange('isRead', e.target.value === 'true')}
          className="px-3 py-2 border border-gray-300 dark:border-dark-4 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-dark-3 dark:text-white"
        >
          {READ_STATUS_OPTIONS.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>
      </div>

      {/* Advanced Filters */}
      {isExpanded && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-200 dark:border-dark-4">
          {/* Date Range */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
              <Calendar className="w-4 h-4" />
              Date Range
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={filters.startDate || ''}
                onChange={(e) => handleFilterChange('startDate', e.target.value)}
                className="px-3 py-2 border border-gray-300 dark:border-dark-4 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-dark-3 dark:text-white text-sm"
              />
              <input
                type="date"
                value={filters.endDate || ''}
                onChange={(e) => handleFilterChange('endDate', e.target.value)}
                className="px-3 py-2 border border-gray-300 dark:border-dark-4 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-dark-3 dark:text-white text-sm"
              />
            </div>
          </div>

          {/* Active Filters Display */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Active Filters
            </label>
            <div className="flex flex-wrap gap-2">
              {filters.type && (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                  Type: {NOTIFICATION_TYPES.find(t => t.value === filters.type)?.label}
                  <button
                    onClick={() => handleFilterChange('type', '')}
                    className="ml-1 hover:text-blue-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              
              {filters.isRead !== undefined && (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                  Status: {filters.isRead ? 'Read' : 'Unread'}
                  <button
                    onClick={() => handleFilterChange('isRead', '')}
                    className="ml-1 hover:text-green-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              
              {filters.startDate && (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
                  From: {filters.startDate}
                  <button
                    onClick={() => handleFilterChange('startDate', '')}
                    className="ml-1 hover:text-purple-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              
              {filters.endDate && (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
                  To: {filters.endDate}
                  <button
                    onClick={() => handleFilterChange('endDate', '')}
                    className="ml-1 hover:text-purple-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}; 