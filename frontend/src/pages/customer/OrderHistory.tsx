import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, ChevronRight, Clock } from 'lucide-react';
import axios from 'axios';
import CustomerLayout from '../../layouts/CustomerLayout';

const OrderHistory = () => {
    const [orders, setOrders] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchOrders();
    }, []);

    const fetchOrders = async () => {
        try {
            const token = localStorage.getItem('accessToken');
            const response = await axios.get(`${import.meta.env.VITE_API_URL}/orders`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            // ✅ Debug log để kiểm tra cấu trúc dữ liệu
            console.log('Orders data:', response.data.data);

            setOrders(response.data.data);
        } catch (error) {
            console.error('Error fetching orders:', error);
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status?.toLowerCase()) {
            case 'completed': return 'bg-emerald-100/text-emerald-700 text-green-400';
            case 'pending': return 'bg-amber-100/text-amber-700 text-yellow-400';
            case 'cancelled': return 'bg-rose-100/text-rose-700 text-red-400';
            default: return 'bg-slate-200/20 text-slate-600';
        }
    };

    // ✅ Function để lấy số lượng items
    const getItemCount = (order: any) => {
        const items = order.details || order.items || order.orderDetails || [];
        return items.length;
    };

    // ✅ Function để lấy payment status
    const getPaymentStatus = (order: any) => {
        return order.paymentStatus || order.payment_status || (order.isPaid ? 'paid' : 'pending');
    };

    if (loading) {
        return (
            <CustomerLayout>
                <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 flex items-center justify-center min-h-screen">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                </div>
            </CustomerLayout>
        );
    }

    if (orders.length === 0) {
        return (
            <CustomerLayout>
                <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 flex items-center justify-center min-h-screen">
                    <div className="text-center">
                        <Package className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                        <h2 className="text-2xl font-bold text-slate-800 mb-2">No orders yet</h2>
                        <p className="text-slate-600 mb-6">Start shopping to see your orders here</p>
                        <Link
                            to="/audiobooks"
                            className="inline-block px-6 py-3 bg-blue-600 text-slate-800 rounded-lg hover:bg-cyan-600"
                        >
                            Browse Audiobooks
                        </Link>
                    </div>
                </div>
            </CustomerLayout>
        );
    }

    return (
        <CustomerLayout>
            <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 py-8 min-h-screen">
                <div className="max-w-4xl mx-auto px-4">
                    <h1 className="text-3xl font-bold text-slate-800 mb-8">Order History</h1>

                    <div className="space-y-4">
                        {orders.map((order) => {
                            const itemCount = getItemCount(order);
                            const paymentStatus = getPaymentStatus(order);

                            return (
                                <Link
                                    key={order._id}
                                    to={`/orders/${order._id}`}
                                    className="block bg-blue-50/50 rounded-lg shadow-sm p-6 hover:bg-blue-50/70 transition-shadow"
                                >
                                    <div className="flex items-start justify-between mb-4">
                                        <div>
                                            <p className="text-sm text-slate-600">Order #{order.orderNumber}</p>
                                            <p className="text-sm text-slate-400 flex items-center mt-1">
                                                <Clock className="w-4 h-4 mr-1" />
                                                {new Date(order.orderDate || order.createdAt).toLocaleDateString('vi-VN')}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order.status)}`}>
                                                {order.status || 'pending'}
                                            </span>
                                            <p className="text-lg font-bold text-slate-800 mt-2">
                                                {(order.total || order.totalAmount || 0).toLocaleString('vi-VN')}₫
                                            </p>
                                        </div>
                                    </div>

                                    <div className="border-t border-slate-200 pt-4">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-sm text-slate-600">
                                                    {itemCount > 0 ? `${itemCount} item${itemCount > 1 ? 's' : ''}` : 'No items'}
                                                </p>
                                                <p className="text-sm text-slate-400 capitalize">
                                                    Payment: {paymentStatus}
                                                </p>
                                            </div>
                                            <ChevronRight className="w-5 h-5 text-slate-400" />
                                        </div>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                </div>
            </div>
        </CustomerLayout>
    );
};

export default OrderHistory;
