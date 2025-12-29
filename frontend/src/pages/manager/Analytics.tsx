import React, { useEffect, useState } from 'react';
import { useAnalytics } from '../../hooks/manager/useAnalytics';
import { DashboardStats, RevenueChart, TopAudiobooks, ActivityChart } from '../../components/manager/Analytics';
import { DateRangePicker } from '../../components/manager/SharedComponents';

const Analytics: React.FC = () => {
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
    endDate: new Date()
  });

  const {
    dashboardData,
    topAudiobooks,
    conversionFunnel,
    loading,
    error,
    fetchDashboard,
    fetchTopAudiobooks,
    fetchConversionFunnel
  } = useAnalytics();

  useEffect(() => {
    loadAnalytics();
  }, [dateRange]);

  const loadAnalytics = async () => {
    await Promise.all([
      fetchDashboard(dateRange.startDate, dateRange.endDate),
      fetchTopAudiobooks(dateRange.startDate, dateRange.endDate, 10),
      fetchConversionFunnel(dateRange.startDate, dateRange.endDate)
    ]);
  };

  const handleDateRangeChange = (start: Date, end: Date) => {
    setDateRange({ startDate: start, endDate: end });
  };

  if (loading && !dashboardData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
          <button
            onClick={loadAnalytics}
            className="mt-2 text-red-600 hover:text-red-800 font-medium"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
          <p className="text-gray-600 mt-1">Detailed performance metrics and insights</p>
        </div>
        <DateRangePicker
          startDate={dateRange.startDate}
          endDate={dateRange.endDate}
          onChange={handleDateRangeChange}
        />
      </div>

      {dashboardData && <DashboardStats data={dashboardData} />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {dashboardData && (
          <RevenueChart
            dateRange={dateRange}
            revenue={dashboardData.revenue}
          />
        )}
        {conversionFunnel && (
          <ActivityChart
            funnelData={conversionFunnel}
          />
        )}
      </div>

      {topAudiobooks && topAudiobooks.length > 0 && (
        <TopAudiobooks
          audiobooks={topAudiobooks}
          onViewDetails={(id) => window.location.href = `/manager/audiobooks/edit/${id}`}
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Avg Order Value</h3>
          <p className="text-3xl font-bold text-blue-600">
            {dashboardData ? Math.round(dashboardData.revenue / dashboardData.orders || 0).toLocaleString('vi-VN') : '0'}₫
          </p>
          <p className="text-sm text-gray-500 mt-2">Per transaction</p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Engagement Rate</h3>
          <p className="text-3xl font-bold text-green-600">
            {dashboardData ? ((dashboardData.demoPlays / dashboardData.pageViews) * 100).toFixed(1) : '0'}%
          </p>
          <p className="text-sm text-gray-500 mt-2">Demo plays vs views</p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Return Rate</h3>
          <p className="text-3xl font-bold text-purple-600">
            {dashboardData ? ((dashboardData.uniqueVisitors / dashboardData.pageViews) * 100).toFixed(1) : '0'}%
          </p>
          <p className="text-sm text-gray-500 mt-2">Returning visitors</p>
        </div>
      </div>
    </div>
  );
};

export default Analytics;

