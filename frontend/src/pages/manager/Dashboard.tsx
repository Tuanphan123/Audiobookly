
import React, { useState, useEffect } from 'react';
import { LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { api } from '../../services/api/client'

const Dashboard = () => {
  const [timeRange, setTimeRange] = useState('7days');
  const [refreshing, setRefreshing] = useState(false);
  const [audiobookStats, setAudiobookStats] = useState<any>(null);
  const [orderStats, setOrderStats] = useState<any>(null);
  const [customerStats, setCustomerStats] = useState<any>(null);
  const [couponStats, setCouponStats] = useState<any>(null);

  useEffect(() => {
    console.log('⏰ TimeRange changed to:', timeRange);
    loadAllData();

    // Auto refresh mỗi 30 giây
    const interval = setInterval(() => {
      loadAllData();
    }, 30000);

    return () => clearInterval(interval);
  }, [timeRange]);

  const loadAllData = async () => {
    setRefreshing(true);
    try {
      console.log('🔄 Loading data with timeRange:', timeRange);

      const [audiobooksRes, ordersRes, customersRes, couponsRes] = await Promise.all([
        api.get(`/manager/stats?timeRange=${timeRange}`),
        api.get(`/manager/orders/stats?timeRange=${timeRange}`),
        api.get(`/manager/customers/stats?timeRange=${timeRange}`),
        api.get(`/manager/coupons-stats?timeRange=${timeRange}`)
      ]);

      console.log('📊 Audiobooks Response:', audiobooksRes.data);
      console.log('📦 Orders Response:', ordersRes.data);
      console.log('👥 Customers Response:', customersRes.data);
      console.log('🎫 Coupons Response:', couponsRes.data);

      // Handle different response structures
      setAudiobookStats(audiobooksRes.data?.data || audiobooksRes.data);
      setOrderStats(ordersRes.data?.data || ordersRes.data);
      setCustomerStats(customersRes.data?.data || customersRes.data);
      setCouponStats(couponsRes.data?.data?.summary || couponsRes.data?.data || couponsRes.data);
    } catch (error) {
      console.error('❌ Failed to load dashboard data:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    loadAllData();
  };

  const totalRevenue = orderStats?.totalRevenue || orderStats?.revenue || orderStats?.total_revenue || 0;
  const totalOrders = orderStats?.totalOrders || orderStats?.total || orderStats?.count || 0;
  const totalCustomers = customerStats?.total || customerStats?.totalCustomers || customerStats?.count || 0;
  const activeAudiobooks = audiobookStats?.total || audiobookStats?.totalAudiobooks || audiobookStats?.count || 0;

  console.log('💰 Revenue:', totalRevenue, '📦 Orders:', totalOrders, '👥 Customers:', totalCustomers, '🎧 Audiobooks:', activeAudiobooks);

  const revenueData = orderStats?.dailyRevenue || orderStats?.revenueByDay || [];

  const genreColors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
  const genreData = (
    orderStats?.salesByGenre ||
    audiobookStats?.byGenre ||
    audiobookStats?.genreStats ||
    []
  ).map((item: any, index: number) => ({
    name: item._id || item.genre || item.name || 'Unknown',
    value: item.count || item.total || item.value || 0,
    color: genreColors[index % genreColors.length]
  })) || [];

  const topAudiobooks = orderStats?.topAudiobooks || orderStats?.topSelling || [];

  // Create order status from stats object properties
  const orderStatusData = orderStats ? [
    { status: 'Completed', count: orderStats.completed || 0, color: '#10b981' },
    { status: 'Pending', count: orderStats.pending || 0, color: '#3b82f6' },
    { status: 'Processing', count: orderStats.processing || 0, color: '#f59e0b' },
    { status: 'Cancelled', count: orderStats.cancelled || 0, color: '#ef4444' }
  ].map(item => ({
    ...item,
    percentage: totalOrders > 0 ? (item.count / totalOrders * 100) : 0
  })).filter(item => item.count > 0) : [];

  console.log('📈 Revenue Data:', revenueData);
  console.log('🎨 Genre Data:', genreData);
  console.log('📊 Order Status:', orderStatusData);
  console.log('⭐ Top Audiobooks:', topAudiobooks);

  const StatCard = ({ title, value, change, icon, prefix = '', suffix = '', loading }: any) => (
    <div className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          {loading ? (
            <div className="mt-2 h-9 bg-gray-200 rounded animate-pulse"></div>
          ) : (
            <>
              <p className="mt-2 text-3xl font-semibold text-gray-900">
                {prefix}{typeof value === 'number' ? value.toLocaleString() : value}{suffix}
              </p>
              {change !== undefined && (
                <div className="mt-2 flex items-center">
                  {change >= 0 ? (
                    <svg className="w-4 h-4 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                    </svg>
                  )}
                  <span className={`ml-1 text-sm font-medium ${change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {Math.abs(change).toFixed(1)}%
                  </span>
                  <span className="ml-2 text-sm text-gray-500">vs last period</span>
                </div>
              )}
            </>
          )}
        </div>
        <div className="text-4xl ml-4">{icon}</div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6 pb-8">
        {/* Header */}
        <div className="flex justify-between items-center flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dashboard Overview</h1>
            <p className="text-gray-600 mt-1">Welcome back! Here's what's happening with your store</p>
          </div>
          <div className="flex space-x-3">
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="today">Today</option>
              <option value="7days">Last 7 Days</option>
              <option value="30days">Last 30 Days</option>
              <option value="90days">Last 90 Days</option>
            </select>
            <button
              onClick={handleRefresh}
              className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 flex items-center space-x-2"
              disabled={refreshing}
            >
              <svg className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Total Revenue"
            value={`${totalRevenue.toLocaleString('vi-VN')}₫`}
            change={orderStats?.revenueChange}
            icon="💰"
            loading={!orderStats}
          />
          <StatCard
            title="Total Orders"
            value={totalOrders}
            change={orderStats?.ordersChange}
            icon="📦"
            loading={!orderStats}
          />
          <StatCard
            title="Total Customers"
            value={totalCustomers}
            change={customerStats?.change}
            icon="👥"
            loading={!customerStats}
          />
          <StatCard
            title="Active Audiobooks"
            value={activeAudiobooks}
            change={audiobookStats?.change}
            icon="🎧"
            loading={!audiobookStats}
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Revenue Chart */}
          <div className="lg:col-span-2 bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-semibold text-gray-900">Revenue & Orders Trend</h2>
              <div className="flex space-x-2">
                <span className="flex items-center text-sm">
                  <span className="w-3 h-3 bg-blue-600 rounded-full mr-2"></span>
                  Revenue
                </span>
                <span className="flex items-center text-sm">
                  <span className="w-3 h-3 bg-green-600 rounded-full mr-2"></span>
                  Orders
                </span>
              </div>
            </div>
            {!orderStats || revenueData.length === 0 ? (
              <div className="h-[300px] flex items-center justify-center">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="text-gray-500 mt-4">Loading chart data...</p>
                </div>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip />
                  <Line yAxisId="left" type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2} />
                  <Line yAxisId="right" type="monotone" dataKey="orders" stroke="#10b981" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Genre Distribution */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-6">Sales by Genre</h2>
            {!audiobookStats || genreData.length === 0 ? (
              <div className="h-[300px] flex items-center justify-center">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="text-gray-500 mt-4">Loading genre data...</p>
                </div>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={genreData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }: any) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {genreData.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Order Status & Top Audiobooks */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Order Status */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-6">Order Status Distribution</h2>
            {!orderStats || orderStatusData.length === 0 ? (
              <div className="h-[200px] flex items-center justify-center">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              <div className="space-y-4">
                {orderStatusData.map((item: any) => (
                  <div key={item.status}>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium text-gray-700">{item.status}</span>
                      <span className="text-sm text-gray-600">{item.count} ({item.percentage.toFixed(1)}%)</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="h-2 rounded-full transition-all duration-500"
                        style={{
                          width: `${item.percentage}%`,
                          backgroundColor: item.color
                        }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Top Audiobooks */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-6">Top Selling Audiobooks</h2>
            {!orderStats || topAudiobooks.length === 0 ? (
              <div className="h-[200px] flex items-center justify-center">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="text-gray-500 mt-4">Loading top audiobooks...</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {topAudiobooks.map((book: any, index: number) => (
                  <div key={book._id} className="flex items-center space-x-4 pb-4 border-b last:border-b-0">
                    <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-sm font-semibold text-blue-600">{index + 1}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{book.title}</p>
                      <p className="text-xs text-gray-500">{book.author || 'Unknown Author'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900">{book.revenue.toLocaleString('vi-VN')}₫</p>
                      <p className="text-xs text-gray-500">{book.sales || 0} sales</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Additional Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Audiobook Stats */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Audiobooks</h3>
            {!audiobookStats ? (
              <div className="animate-pulse space-y-3">
                <div className="h-4 bg-gray-200 rounded"></div>
                <div className="h-4 bg-gray-200 rounded"></div>
                <div className="h-4 bg-gray-200 rounded"></div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Free</span>
                  <span className="text-sm font-medium text-gray-900">{audiobookStats.free || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Premium</span>
                  <span className="text-sm font-medium text-gray-900">{audiobookStats.paid || 0}</span>
                </div>
                <div className="flex justify-between pt-2 border-t">
                  <span className="text-sm text-gray-600">Avg Price</span>
                  <span className="text-sm font-medium text-gray-900">{(audiobookStats.avgPrice || 0).toLocaleString('vi-VN')}₫</span>
                </div>
              </div>
            )}
          </div>

          {/* Customer Stats */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Customers</h3>
            {!customerStats ? (
              <div className="animate-pulse space-y-3">
                <div className="h-4 bg-gray-200 rounded"></div>
                <div className="h-4 bg-gray-200 rounded"></div>
                <div className="h-4 bg-gray-200 rounded"></div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Active</span>
                  <span className="text-sm font-medium text-gray-900">{customerStats.active || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Inactive</span>
                  <span className="text-sm font-medium text-gray-900">{customerStats.inactive || 0}</span>
                </div>
                <div className="flex justify-between pt-2 border-t">
                  <span className="text-sm text-gray-600">New This Month</span>
                  <span className="text-sm font-medium text-gray-900">{customerStats.newThisMonth || 0}</span>
                </div>
              </div>
            )}
          </div>

          {/* Coupon Stats */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Coupons</h3>
            {!couponStats ? (
              <div className="animate-pulse space-y-3">
                <div className="h-4 bg-gray-200 rounded"></div>
                <div className="h-4 bg-gray-200 rounded"></div>
                <div className="h-4 bg-gray-200 rounded"></div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Active</span>
                  <span className="text-sm font-medium text-gray-900">{couponStats.activeCoupons || couponStats.active || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Inactive</span>
                  <span className="text-sm font-medium text-gray-900">{couponStats.inactiveCoupons || couponStats.inactive || 0}</span>
                </div>
                <div className="flex justify-between pt-2 border-t">
                  <span className="text-sm text-gray-600">Total Used</span>
                  <span className="text-sm font-medium text-gray-900">{couponStats.totalUsed || 0}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button
            onClick={() => window.location.href = '/manager/audiobooks'}
            className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow text-center"
          >
            <div className="text-3xl mb-2">📚</div>
            <p className="text-sm font-medium text-gray-900">Manage Audiobooks</p>
          </button>
          <button
            onClick={() => window.location.href = '/manager/orders'}
            className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow text-center"
          >
            <div className="text-3xl mb-2">📦</div>
            <p className="text-sm font-medium text-gray-900">View Orders</p>
          </button>
          <button
            onClick={() => window.location.href = '/manager/coupons/create'}
            className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow text-center"
          >
            <div className="text-3xl mb-2">🎫</div>
            <p className="text-sm font-medium text-gray-900">Create Coupon</p>
          </button>
          <button
            onClick={() => window.location.href = '/manager/customers'}
            className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow text-center"
          >
            <div className="text-3xl mb-2">👥</div>
            <p className="text-sm font-medium text-gray-900">View Customers</p>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

