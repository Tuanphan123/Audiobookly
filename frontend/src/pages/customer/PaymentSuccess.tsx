import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle } from 'lucide-react';
import axios from 'axios';
import CustomerLayout from '../../layouts/CustomerLayout';

const PaymentSuccess = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [order, setOrder] = useState<any>(null);
    const orderId = searchParams.get('orderId');

    useEffect(() => {
        if (orderId) {
            fetchOrder();
        }
    }, [orderId]);

    const fetchOrder = async () => {
        try {
            const token = localStorage.getItem('accessToken');
            const response = await axios.get(
                `${import.meta.env.VITE_API_URL}/orders/${orderId}`,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setOrder(response.data.data);
        } catch (error) {
            console.error('Error fetching order:', error);
        }
    };

    return (
        <CustomerLayout>
            <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 flex items-center justify-center px-4 min-h-screen">
                <div className="max-w-md w-full bg-blue-50/50 backdrop-blur-sm rounded-lg shadow-xl p-8 text-center border border-border-slate-200">
                    <CheckCircle className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
                    <h1 className="text-2xl font-bold text-slate-800 mb-2">Payment Successful!</h1>
                    <p className="text-slate-200 mb-6">Your order has been confirmed</p>

                    {order && (
                        <div className="bg-sky-50/80 rounded-lg p-4 mb-6 text-left border border-border-slate-200">
                            <div className="flex justify-between mb-2">
                                <span className="text-slate-300">Order Number:</span>
                                <span className="font-semibold text-slate-800">{order.orderNumber}</span>
                            </div>
                            <div className="flex justify-between mb-2">
                                <span className="text-slate-300">Total Amount:</span>
                                <span className="font-semibold text-slate-800">{order.total.toLocaleString('vi-VN')}₫</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-300">Status:</span>
                                <span className="font-semibold text-emerald-500">Paid</span>
                            </div>
                        </div>
                    )}

                    <div className="space-y-3">
                        <button
                            onClick={() => navigate('/library')}
                            className="w-full py-3 bg-blue-600 text-slate-800 rounded-lg hover:bg-cyan-600 transition-colors font-semibold"
                        >
                            Go to My Library
                        </button>
                        <button
                            onClick={() => navigate('/orders')}
                            className="w-full py-3 bg-slate-200 text-slate-800 rounded-lg hover:bg-slate-300 transition-colors font-semibold"
                        >
                            View Order Details
                        </button>
                    </div>
                </div>
            </div>
        </CustomerLayout>

    );
};

export default PaymentSuccess;