import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useOrders } from '../../hooks/manager/useOrders';
import { OrderStatusBadge } from '../../components/manager/OrderManagement';

const OrderDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getOrderDetail, loading } = useOrders();

  const [order, setOrder] = useState<any>(null);

  const getImageUrl = (imagePath: string) => {
    if (!imagePath) return 'https://via.placeholder.com/80x80?text=No+Image';
    if (imagePath.startsWith('http')) return imagePath;
    
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    const cleanPath = imagePath.replace(/^\/+/, '');
    return `${API_URL.replace('/api', '')}/${cleanPath}`;
  };

  useEffect(() => {
    if (id) {
      loadOrder();
    }
  }, [id]);

  const loadOrder = async () => {
    try {
      const data = await getOrderDetail(id!);
      const orderData = data.order || data;

      const processedOrder = {
        ...orderData,
        details: orderData.items || data.details || [],
        summary: data.summary?.total > 0 ? data.summary : {
          subtotal: orderData.subtotal || 0,
          discount: orderData.discount || 0,
          tax: orderData.tax || 0,
          total: orderData.total || 0
        },
        payment: data.payment || (orderData.paymentStatus ? {
          method: orderData.paymentMethod || 'unknown',
          status: orderData.paymentStatus,
          transactionId: orderData.transactionId,
          paidAt: orderData.paymentDate
        } : null),
        coupon: orderData.couponId && typeof orderData.couponId === 'object'
          ? orderData.couponId
          : null,
        couponCode: orderData.couponCode
      };

      setOrder(processedOrder);
    } catch (err) {
      console.error('Failed to load order:', err);
    }
  };

  if (loading && !order) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-800">Order not found</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <button
            onClick={() => navigate('/manager/orders')}
            className="text-blue-600 hover:text-blue-800 mb-2 flex items-center"
          >
            <svg className="w-5 h-5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Orders
          </button>
          <h1 className="text-2xl font-bold text-gray-900">
            Order #{order.orderNumber || order.order?.orderNumber || 'N/A'}
          </h1>
        </div>
      </div>

      {/* Order Info */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Order Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order Items */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Order Items</h2>
            <div className="space-y-4">
              {(order.details && order.details.length > 0) ? (
                order.details.map((item: any, index: number) => {
                  const audiobook = typeof item.audiobookId === 'object' ? item.audiobookId : null;
                  const coverImage = audiobook?.coverImage || item.coverImage;
                  const title = audiobook?.title || item.title || item.name || 'N/A';
                  const author = audiobook?.author || item.author;
                  const genre = audiobook?.genre || item.genre;
                  const duration = audiobook?.duration || item.duration;

                  return (
                    <div key={item._id || audiobook?._id || `item-${index}`} className="flex items-start justify-between py-4 border-b last:border-b-0">
                      <div className="flex items-start space-x-4">
                        <img
                          src={getImageUrl(coverImage)}
                          alt={title}
                          className="w-20 h-20 rounded object-cover flex-shrink-0"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.src = 'https://via.placeholder.com/80x80?text=No+Image';
                          }}
                        />
                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900">{title}</h3>
                          {author && <p className="text-sm text-gray-600 mt-1"><span className="font-medium">Author:</span> {author}</p>}
                          {genre && <p className="text-sm text-gray-600"><span className="font-medium">Genre:</span> {genre}</p>}
                          {duration && <p className="text-sm text-gray-600"><span className="font-medium">Duration:</span> {duration}</p>}
                          <p className="text-sm text-gray-500 mt-1">Quantity: {item.quantity}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">{(item.price || 0).toLocaleString('vi-VN')}₫</p>
                        <p className="text-sm text-gray-600">Total: {((item.price || 0) * (item.quantity || 1)).toLocaleString('vi-VN')}₫</p>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-gray-500 text-sm">No items in this order</p>
              )}
            </div>
          </div>

          {/* Payment Info */}
          {order.payment && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Payment Information</h2>
              <dl className="grid grid-cols-2 gap-4">
                <div>
                  <dt className="text-sm text-gray-500">Method</dt>
                  <dd className="text-sm font-medium text-gray-900 mt-1">{order.payment.method}</dd>
                </div>
                <div>
                  <dt className="text-sm text-gray-500">Status</dt>
                  <dd className="mt-1">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      order.payment.status === 'paid' ? 'bg-green-100 text-green-800' :
                      order.payment.status === 'refunded' ? 'bg-purple-100 text-purple-800' :
                      order.payment.status === 'failed' ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {order.payment.status}
                    </span>
                  </dd>
                </div>
                {order.payment.transactionId && (
                  <div className="col-span-2">
                    <dt className="text-sm text-gray-500">Transaction ID</dt>
                    <dd className="text-sm font-medium text-gray-900 mt-1">{order.payment.transactionId}</dd>
                  </div>
                )}
                {order.payment.paidAt && (
                  <div className="col-span-2">
                    <dt className="text-sm text-gray-500">Payment Date</dt>
                    <dd className="text-sm font-medium text-gray-900 mt-1">{new Date(order.payment.paidAt).toLocaleString()}</dd>
                  </div>
                )}
              </dl>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Customer Info */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Customer</h2>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-500">Name</p>
                <p className="font-medium text-gray-900">{order.userId?.name || order.userName || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Email</p>
                <p className="font-medium text-gray-900">{order.userId?.email || order.userEmail || 'N/A'}</p>
              </div>
              {(order.userId?.phone || order.userPhone) && (
                <div>
                  <p className="text-sm text-gray-500">Phone</p>
                  <p className="font-medium text-gray-900">{order.userId?.phone || order.userPhone}</p>
                </div>
              )}
            </div>
          </div>

          {/* Order Details */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Order Details</h2>
            <dl className="space-y-3">
              <div>
                <dt className="text-sm text-gray-500">Order ID</dt>
                <dd className="text-sm font-mono text-gray-900 mt-1">{order._id || 'N/A'}</dd>
              </div>
              <div>
                <dt className="text-sm text-gray-500">Created</dt>
                <dd className="text-sm text-gray-900 mt-1">{order.createdAt ? new Date(order.createdAt).toLocaleString() : 'N/A'}</dd>
              </div>
              <div>
                <dt className="text-sm text-gray-500">Last Updated</dt>
                <dd className="text-sm text-gray-900 mt-1">{order.updatedAt ? new Date(order.updatedAt).toLocaleString() : 'N/A'}</dd>
              </div>
            </dl>
          </div>

          {/* Order Summary */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Summary</h2>
            <dl className="space-y-3">
              <div className="flex justify-between">
                <dt className="text-sm text-gray-500">Subtotal</dt>
                <dd className="text-sm font-medium text-gray-900">{(order.summary?.subtotal || 0).toLocaleString('vi-VN')}₫</dd>
              </div>
              {(order.summary?.discount || order.discount || 0) > 0 && (
                <div className="flex justify-between">
                  <dt className="text-sm text-gray-500">Discount</dt>
                  <dd className="text-sm font-medium text-green-600">-{(order.summary?.discount || order.discount || 0).toLocaleString('vi-VN')}₫</dd>
                </div>
              )}
              <div className="flex justify-between pt-3 border-t border-gray-200">
                <dt className="text-base font-semibold text-gray-900">Total</dt>
                <dd className="text-base font-semibold text-gray-900">{(order.summary?.total || order.total || order.totalAmount || 0).toLocaleString('vi-VN')}₫</dd>
              </div>
            </dl>
          </div>

          {/* Status */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Status</h2>
            {order.status ? (
              <OrderStatusBadge status={order.status} />
            ) : (
              <span className="text-gray-500 text-sm">No status available</span>
            )}
            <p className="text-sm text-gray-500 mt-2">
              Last updated: {order.updatedAt ? new Date(order.updatedAt).toLocaleString() : 'N/A'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDetail;