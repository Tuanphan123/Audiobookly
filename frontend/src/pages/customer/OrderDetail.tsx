import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft, Package, CreditCard, Calendar, AlertCircle } from 'lucide-react';
import axios from 'axios';
import CustomerLayout from '../../layouts/CustomerLayout';

const OrderDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [order, setOrder] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchOrderDetail();
    }, [id]);

    const fetchOrderDetail = async () => {
        try {
            const token = localStorage.getItem('accessToken');
            const response = await axios.get(`${import.meta.env.VITE_API_URL}/orders/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            console.log('Order data:', response.data.data);

            setOrder(response.data.data);
        } catch (error) {
            console.error('Error fetching order:', error);
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status?.toLowerCase()) {
            case 'completed': return 'bg-emerald-100/text-emerald-700 text-green-400';
            case 'pending': return 'bg-amber-100/text-amber-700 text-amber-600';
            case 'cancelled': return 'bg-rose-100/text-rose-700 text-rose-600';
            default: return 'bg-slate-600/20 text-slate-600';
        }
    };

    const getPaymentStatusColor = (status: string) => {
        switch (status?.toLowerCase()) {
            case 'paid': return 'text-emerald-600';
            case 'pending': return 'text-amber-600';
            case 'failed': return 'text-rose-600';
            default: return 'text-slate-600';
        }
    };

    if (loading) {
        return (
            <CustomerLayout>
                <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 flex items-center justify-center min-h-screen">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
                </div>
            </CustomerLayout>
        );
    }

    if (!order) {
        return (
            <CustomerLayout>
                <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 flex items-center justify-center min-h-screen">
                    <div className="text-center">
                        <h2 className="text-2xl font-bold text-slate-800 mb-2">Order not found</h2>
                        <button onClick={() => navigate('/orders')} className="text-indigo-400 hover:text-indigo-300">
                            Back to orders
                        </button>
                    </div>
                </div>
            </CustomerLayout>
        );
    }

    // ✅ Lấy danh sách items từ nhiều nguồn có thể
    const orderItems = order.details || order.items || order.orderDetails || [];

    // ✅ Lấy payment status từ nhiều field có thể
    const paymentStatus = order.paymentStatus || order.payment_status || order.isPaid ? 'paid' : 'pending';

    return (
        <CustomerLayout>
            <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 py-8 min-h-screen">
                <div className="max-w-4xl mx-auto px-4">
                    <button
                        onClick={() => navigate('/orders')}
                        className="flex items-center text-slate-600 hover:text-slate-800 mb-6"
                    >
                        <ChevronLeft className="w-5 h-5 mr-1" />
                        Back to Orders
                    </button>

                    <div className="bg-blue-50/50 rounded-lg shadow-sm p-6 mb-6">
                        <div className="flex items-start justify-between mb-6">
                            <div>
                                <h1 className="text-2xl font-bold text-slate-800 mb-2">Order Details</h1>
                                <p className="text-slate-600">Order #{order.orderNumber}</p>
                            </div>
                            <span className={`px-4 py-2 rounded-full text-sm font-medium ${getStatusColor(order.status)}`}>
                                {order.status || 'pending'}
                            </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                            <div className="flex items-start gap-3">
                                <Calendar className="w-5 h-5 text-slate-600 mt-1" />
                                <div>
                                    <p className="text-sm text-slate-600">Order Date</p>
                                    <p className="font-medium text-slate-800">
                                        {new Date(order.orderDate || order.createdAt).toLocaleDateString('vi-VN')}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <Package className="w-5 h-5 text-slate-600 mt-1" />
                                <div>
                                    <p className="text-sm text-slate-600">Items</p>
                                    <p className="font-medium text-slate-800">{orderItems.length} audiobook(s)</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <CreditCard className="w-5 h-5 text-slate-600 mt-1" />
                                <div>
                                    <p className="text-sm text-slate-600">Payment Status</p>
                                    <p className={`font-medium capitalize ${getPaymentStatusColor(paymentStatus)}`}>
                                        {paymentStatus}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Order Items */}
                    <div className="bg-blue-50/50 rounded-lg shadow-sm p-6 mb-6">
                        <h2 className="text-xl font-semibold text-slate-800 mb-4">Items</h2>

                        {orderItems.length === 0 ? (
                            <div className="text-center py-8 text-slate-600">
                                <AlertCircle className="w-12 h-12 mx-auto mb-2 text-slate-600" />
                                <p>No items found in this order</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {orderItems.map((item: any, index: number) => {
                                    const audiobook = item.audiobookId || item.audiobook || item.book || {};
                                    const title = audiobook.title || item.title || 'Untitled';
                                    const price = item.price || item.unitPrice || 0;
                                    const quantity = item.quantity || 1;

                                    return (
                                        <div key={item._id || index} className="flex gap-4 pb-4 border-b border-slate-200 last:border-0">

                                            <div className="flex-1">
                                                <h3 className="font-semibold text-slate-800">{title}</h3>
                                                <p className="text-sm text-slate-600 mt-1">Quantity: {quantity}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="font-semibold text-slate-800">
                                                    {(price * quantity).toLocaleString('vi-VN')}₫
                                                </p>
                                                <p className="text-sm text-slate-600">{price.toLocaleString('vi-VN')}₫ each</p>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Order Summary */}
                    <div className="bg-blue-50/50 rounded-lg shadow-sm p-6">
                        <h2 className="text-xl font-semibold text-slate-800 mb-4">Order Summary</h2>
                        <div className="space-y-2">
                            <div className="flex justify-between text-slate-600">
                                <span>Subtotal</span>
                                <span>{(order.subtotal || 0).toLocaleString('vi-VN')}₫</span>
                            </div>
                            {(order.discount || 0) > 0 && (
                                <div className="flex justify-between text-emerald-600">
                                    <span>Discount</span>
                                    <span>-{order.discount.toLocaleString('vi-VN')}₫</span>
                                </div>
                            )}
                            <div className="flex justify-between text-slate-600">
                                <span>Tax</span>
                                <span>{(order.tax || 0).toLocaleString('vi-VN')}₫</span>
                            </div>
                            <div className="border-t border-slate-200 pt-2 flex justify-between text-xl font-bold text-slate-800">
                                <span>Total</span>
                                <span>{(order.total || order.totalAmount || 0).toLocaleString('vi-VN')}₫</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </CustomerLayout>
    );
};

export default OrderDetail;
