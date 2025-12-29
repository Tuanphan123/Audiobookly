import React, { useEffect, useState } from 'react';
import { useActivityLogs } from '../../hooks/manager/useActivityLogs';
import { ActivityLogTable, ActivityLogFilters } from '../../components/manager/ActivityManagement';
import { SearchBar } from '../../components/manager/SharedComponents';

const ActivityLogs: React.FC = () => {
  const { logs, pagination, loading, error, fetchLogs } = useActivityLogs();

  const [filters, setFilters] = useState({
    action: '',
    targetType: '',
    startDate: '',
    endDate: '',
    search: '',
    skip: 0,
    limit: 50
  });

  useEffect(() => {
    fetchLogs(filters);
  }, [filters]);

  const handleSearch = (search: string) => {
    setFilters({ ...filters, search, skip: 0 });
  };

  const handleFilterChange = (newFilters: any) => {
    setFilters({ ...filters, ...newFilters, skip: 0 });
  };

  const handleLoadMore = () => {
    setFilters({ ...filters, skip: filters.skip + filters.limit });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Activity Logs</h1>
        <p className="text-gray-600 mt-1">Track all administrative actions</p>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0 md:space-x-4">
          <div className="flex-1 max-w-md">
            <SearchBar
              value={filters.search}
              onChange={handleSearch}
              placeholder="Search by admin, action, target..."
            />
          </div>
          <ActivityLogFilters
            filters={filters}
            onChange={handleFilterChange}
          />
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {/* Activity Logs Table */}
      <ActivityLogTable
        logs={logs}
        loading={loading}
        hasMore={logs.length < pagination.total}
        onLoadMore={handleLoadMore}
      />
    </div>
  );
};

export default ActivityLogs;

