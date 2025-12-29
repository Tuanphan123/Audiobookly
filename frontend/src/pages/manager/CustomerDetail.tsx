import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCustomers } from '../../hooks/manager/useCustomers';
import { RefundModal } from '../../components/manager/CustomerManagement';

const CustomerDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getCustomerDetail, getCustomerOrders, loading } = useCustomers();

  const [customer, setCustomer] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'info' | 'orders'>('info');
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      loadCustomer();
      loadOrders();
    }
  }, [id]);

  const loadCustomer = async () => {
    try {
      const data = await getCustomerDetail(id!);
      setCustomer(data);
    } catch (err) {
      console.error('Failed to load customer:', err);
    }
  };

  const loadOrders = async () => {
    if (!id) return;
    
    setOrdersLoading(true);
    try {
      const response = await getCustomerOrders(id);
      console.log('Orders response:', response);
      
      // Response structure: { orders: [...], pagination: {...} }
      const ordersList = response.orders || [];
      setOrders(Array.isArray(ordersList) ? ordersList : []);
    } catch (err: any) {
      console.error('Failed to load orders:', err);
      setOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  };

  if (loading && !customer) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-800">Customer not found</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <button
            onClick={() => navigate('/manager/customers')}
            className="text-blue-600 hover:text-blue-800 mb-2"
          >
            ← Back to Customers
          </button>
          <h1 className="text-2xl font-bold text-gray-900">{customer.name}</h1>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="border-b border-gray-200">
          <nav className="flex -mb-px">
            <button
              onClick={() => setActiveTab('info')}
              className={`px-6 py-4 text-sm font-medium border-b-2 ${
                activeTab === 'info'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Customer Info
            </button>
            <button
              onClick={() => setActiveTab('orders')}
              className={`px-6 py-4 text-sm font-medium border-b-2 ${
                activeTab === 'orders'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Order History ({orders.length})
            </button>
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'info' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Personal Information</h3>
                <dl className="space-y-3">
                  <div>
                    <dt className="text-sm text-gray-500">Email</dt>
                    <dd className="text-sm font-medium text-gray-900">{customer.email}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-gray-500">Phone</dt>
                    <dd className="text-sm font-medium text-gray-900">{customer.phone || 'Not provided'}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-gray-500">Status</dt>
                    <dd>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        customer.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {customer.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-gray-500">Member Since</dt>
                    <dd className="text-sm font-medium text-gray-900">
                      {new Date(customer.createdAt).toLocaleDateString()}
                    </dd>
                  </div>
                </dl>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Statistics</h3>
                <dl className="space-y-3">
                  <div>
                    <dt className="text-sm text-gray-500">Total Orders</dt>
                    <dd className="text-sm font-medium text-gray-900">{customer.totalOrders || 0}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-gray-500">Total Spent</dt>
                    <dd className="text-sm font-medium text-gray-900">{(customer.totalSpent || 0).toLocaleString('vi-VN')}₫</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-gray-500">Audiobooks Owned</dt>
                    <dd className="text-sm font-medium text-gray-900">{customer.totalAudiobooks || 0}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-gray-500">Last Order</dt>
                    <dd className="text-sm font-medium text-gray-900">
                      {customer.lastOrderDate ? new Date(customer.lastOrderDate).toLocaleDateString() : 'Never'}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold text-gray-900">Order History</h3>
                <button
                  onClick={loadOrders}
                  disabled={ordersLoading}
                  className="text-blue-600 hover:text-blue-800 text-sm disabled:opacity-50"
                >
                  {ordersLoading ? 'Loading...' : 'Refresh'}
                </button>
              </div>
              {ordersLoading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : orders.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500">No orders found</p>
                  <p className="text-sm text-gray-400 mt-2">
                    This customer has not placed any orders yet.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {orders.map((order: any) => (
                    <div key={order._id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <p className="font-medium text-gray-900">
                              Order #{order.orderNumber || order._id?.slice(-6)}
                            </p>
                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                              order.status === 'completed' ? 'bg-green-100 text-green-800' :
                              order.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                              order.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {order.status || 'Unknown'}
                            </span>
                          </div>
                          <p className="text-sm text-gray-500 mt-1">
                            {order.orderDate || order.createdAt 
                              ? new Date(order.orderDate || order.createdAt).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })
                              : 'Date not available'}
                          </p>
                          <div className="mt-2 space-y-1">
                            <p className="text-sm text-gray-600">
                              {order.items?.length || 0} item(s)
                            </p>
                            <p className="text-sm font-medium text-gray-900">
                              Total: {(order.totalAmount || order.total || 0).toLocaleString('vi-VN')}₫
                            </p>
                          </div>
                          {order.items && order.items.length > 0 && (
                            <div className="mt-3 pl-4 border-l-2 border-gray-200">
                              {order.items.map((item: any, idx: number) => (
                                <div key={idx} className="text-sm text-gray-600 py-1">
                                  {item.audiobook?.title || item.title || 'Unknown item'} - {(item.price || 0).toLocaleString('vi-VN')}₫
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="ml-4">
                          {order.status === 'completed' && (
                            <button
                              onClick={() => {
                                setSelectedOrder(order._id);
                                setShowRefundModal(true);
                              }}
                              className="text-blue-600 hover:text-blue-900 text-sm font-medium"
                            >
                              Refund
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <RefundModal
        isOpen={showRefundModal}
        orderId={selectedOrder}
        onClose={() => {
          setShowRefundModal(false);
          setSelectedOrder(null);
        }}
        onSuccess={() => {
          setShowRefundModal(false);
          setSelectedOrder(null);
          loadOrders();
        }}
      />
    </div>
  );
};

export default CustomerDetail;