import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ShoppingBag } from 'lucide-react';
import apiClient from '../../utils/axios';
import { useCart } from '../../contexts/CartContext';
import CustomerLayout from '../../layouts/CustomerLayout';

const Cart = () => {
    const navigate = useNavigate();
    const [cartItems, setCartItems] = useState<any[]>([]);
    const { refreshCart } = useCart();
    const [summary, setSummary] = useState<any>({ totalItems: 0, subtotal: 0, itemCount: 0 });
    const [couponCode, setCouponCode] = useState('');
    const [discount, setDiscount] = useState(0);
    const [loading, setLoading] = useState(true);

    const baseUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

    useEffect(() => {
        fetchCart();
    }, []);

    const fetchCart = async () => {
        try {
            const response = await apiClient.get('/cart');
            setCartItems(response.data.data.items);
            setSummary(response.data.data.summary);
            await refreshCart();
        } catch (error) {
            console.error('Error fetching cart:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleRemoveItem = async (itemId: string) => {
        try {
            await apiClient.delete(`/cart/item/${itemId}`);
            await fetchCart();
        } catch (error) {
            console.error('Error removing item:', error);
        }
    };

    const handleUpdateQuantity = async (itemId: string, quantity: number) => {
        if (quantity < 1) return;
        try {
            await apiClient.put(`/cart/item/${itemId}`, { quantity });
            await fetchCart();
        } catch (error) {
            console.error('Error updating quantity:', error);
        }
    };

    const handleApplyCoupon = async () => {
        try {
            const response = await apiClient.post('/coupon/apply', {
                code: couponCode,
                subtotal: summary.subtotal
            });
            setDiscount(response.data.data.discount);
            alert('Coupon applied successfully!');
        } catch (error: any) {
            alert(error.response?.data?.message || 'Failed to apply coupon');
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    if (cartItems.length === 0) {
        return (
            <CustomerLayout>
                <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 flex items-center justify-center min-h-screen">
                    <div className="text-center">
                        <ShoppingBag className="w-16 h-16 text-slate-500 mx-auto mb-4" />
                        <h2 className="text-2xl font-bold text-slate-800 mb-2">Your cart is empty</h2>
                        <p className="text-slate-500 mb-6">Start shopping to add items to your cart</p>
                        <button
                            onClick={() => navigate('/audiobooks')}
                            className="px-6 py-3 bg-blue-600 text-slate-800 rounded-lg hover:bg-indigo-700"
                        >
                            Browse Audiobooks
                        </button>
                    </div>
                </div>
            </CustomerLayout>
        );
    }

    const total = summary.subtotal - discount;

    return (
        <CustomerLayout>
            <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 py-8 min-h-screen">
                <div className="max-w-7xl mx-auto px-4">
                    <h1 className="text-3xl font-bold text-slate-800 mb-8">Shopping Cart</h1>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Cart Items */}
                        <div className="lg:col-span-2 space-y-4">
                            {cartItems.map((item) => (
                                <div key={item._id} className="bg-blue-50/50 rounded-lg shadow-sm p-6 flex gap-4">
                                    <div className="w-24 h-24 bg-gradient-to-br from-indigo-400 to-blue-400 rounded-lg flex-shrink-0 overflow-hidden">
                                        <img
                                            src={`${baseUrl}${item.coverImage}`}
                                            alt={item.title}
                                            className="w-full h-full object-cover"
                                            onError={(e) => {
                                                e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="96" height="96"%3E%3Crect width="96" height="96" fill="%234f46e5"/%3E%3C/svg%3E';
                                            }}
                                        />
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="font-semibold text-slate-800 mb-1">{item.title}</h3>
                                        <p className="text-sm text-slate-600 mb-2">{item.author}</p>
                                        <p className="text-blue-600 font-semibold">{item.price.toLocaleString('vi-VN')}₫</p>
                                    </div>

                                    <div className="flex flex-col items-end justify-between">
                                        <button
                                            onClick={() => handleRemoveItem(item._id)}
                                            className="text-rose-500 hover:text-red-700"
                                        >
                                            <Trash2 className="w-5 h-5" />
                                        </button>

                                        <p className="font-semibold text-slate-800">{item.subtotal.toLocaleString('vi-VN')}₫</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Order Summary */}
                        <div className="lg:col-span-1">
                            <div className="bg-blue-50/50 rounded-lg shadow-sm p-6 sticky top-4">
                                <h2 className="text-xl font-bold text-slate-800 mb-4">Order Summary</h2>

                                {/* Coupon */}
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Coupon Code</label>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={couponCode}
                                            onChange={(e) => setCouponCode(e.target.value)}
                                            placeholder="Enter code"
                                            className="flex-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                        />
                                        <button
                                            onClick={handleApplyCoupon}
                                            className="px-4 py-2 bg-blue-600 text-slate-800 rounded-lg hover:bg-indigo-700"
                                        >
                                            Apply
                                        </button>
                                    </div>
                                </div>

                                <div className="border-t border-slate-300 pt-4 space-y-2">
                                    <div className="flex justify-between text-slate-600">
                                        <span>Subtotal</span>
                                        <span>{summary.subtotal.toLocaleString('vi-VN')}₫</span>
                                    </div>
                                    {discount > 0 && (
                                        <div className="flex justify-between text-teal-600">
                                            <span>Discount</span>
                                            <span>-{discount.toLocaleString('vi-VN')}₫</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between text-lg font-bold text-slate-800 pt-2 border-t border-slate-300">
                                        <span>Total</span>
                                        <span>{total.toLocaleString('vi-VN')}₫</span>
                                    </div>
                                </div>

                                <button
                                    onClick={() => navigate('/checkout')}
                                    className="w-full mt-6 py-3 bg-blue-600 text-slate-800 rounded-lg hover:bg-indigo-700 font-semibold"
                                >
                                    Proceed to Checkout
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </CustomerLayout>
    );
};

export default Cart;
