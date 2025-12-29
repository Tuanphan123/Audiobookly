import { useNavigate, useSearchParams } from 'react-router-dom';
import { XCircle } from 'lucide-react';
import CustomerLayout from '../../layouts/CustomerLayout';

const PaymentFailed = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const message = searchParams.get('message') || 'Payment failed';

    return (
        <CustomerLayout>
            <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 flex items-center justify-center px-4 min-h-screen">
                <div className="max-w-md w-full bg-blue-50/50 rounded-lg shadow-xl, border-slate-200 p-8 text-center">
                    <XCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
                    <h1 className="text-2xl font-bold text-slate-800 mb-2">Payment Failed</h1>
                    <p className="bg-indigo-600 hover:bg-indigo-700 mb-6">{message}</p>

                    <div className="space-y-3">
                        <button
                            onClick={() => navigate('/cart')}
                            className="w-full py-3 bg-blue-600 text-slate-800 rounded-lg hover:bg-cyan-600 font-semibold"
                        >
                            Return to Cart
                        </button>
                        <button
                            onClick={() => navigate('/home')}
                            className="w-full py-3 bg-slate-200 text-slate-800 rounded-lg hover:bg-slate-300 font-semibold"
                        >
                            Back to Home
                        </button>
                    </div>
                </div>
            </div>
        </CustomerLayout>

    );
};

export default PaymentFailed;
