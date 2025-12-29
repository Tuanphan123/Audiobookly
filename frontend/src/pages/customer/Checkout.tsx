import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, Shield, Tag, ChevronDown, ChevronUp } from 'lucide-react';
import apiClient from '../../utils/axios';
import CustomerLayout from '../../layouts/CustomerLayout';

const Checkout = () => {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<any>(null);
  const [couponCode, setCouponCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);

  const [availableCoupons, setAvailableCoupons] = useState<any[]>([]);
  const [showCoupons, setShowCoupons] = useState(false);
  const [loadingCoupons, setLoadingCoupons] = useState(false);

  useEffect(() => {
    fetchCartSummary();
    fetchAvailableCoupons();
  }, []);

  const fetchCartSummary = async () => {
    try {
      const response = await apiClient.get('/cart/summary');
      setSummary(response.data.data);
    } catch (error) {
      console.error('Error fetching cart summary:', error);
    }
  };

  const fetchAvailableCoupons = async () => {
    setLoadingCoupons(true);
    try {
      const response = await apiClient.get('/coupon/available');
      if (response.data.success) {
        setAvailableCoupons(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching coupons:', error);
    } finally {
      setLoadingCoupons(false);
    }
  };

  const handleApplyCoupon = async (code?: string) => {
    const codeToApply = code || couponCode;

    if (!codeToApply) {
      alert('Vui lòng nhập mã giảm giá');
      return;
    }

    try {
      const response = await apiClient.post(
        '/coupon/apply',
        { code: codeToApply, subtotal: summary.subtotal }
      );

      if (response.data.success) {
        setDiscount(response.data.data.discount);
        setAppliedCoupon(response.data.data);
        setCouponCode(codeToApply);
        alert('Áp dụng mã giảm giá thành công!');
      }
    } catch (error: any) {
      alert(error.response?.data?.message || 'Mã giảm giá không hợp lệ');
      setDiscount(0);
      setAppliedCoupon(null);
    }
  };

  const handleRemoveCoupon = () => {
    setDiscount(0);
    setAppliedCoupon(null);
    setCouponCode('');
  };

  const handleCreateOrder = async () => {
    setLoading(true);
    try {
      console.log('🛒 Creating order...');

      const orderResponse = await apiClient.post('/orders', {
        couponCode: couponCode || undefined
      });

      console.log('📦 Order response:', orderResponse.data);

      if (!orderResponse.data.success) {
        throw new Error(orderResponse.data.message || 'Failed to create order');
      }

      const orderId = orderResponse.data.data.order._id;
      console.log('✅ Order created with ID:', orderId);

      setTimeout(() => {
        console.log('🔄 Navigating to QR page...');
        navigate(`/payment/qr?orderId=${orderId}`, { replace: true });
      }, 500);

    } catch (error: any) {
      console.error('❌ Order creation error:', error);
      alert(error.response?.data?.message || error.message || 'Failed to create order');
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price).replace(/\s/g, '');
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN');
  };

  const calculateDiscountPercent = (coupon: any) => {
    if (coupon.discountType === 'percentage') {
      return `${coupon.discountValue}%`;
    } else {
      return formatPrice(coupon.discountValue);
    }
  };

  if (!summary) {
    return (
      <CustomerLayout>
        <div className="min-h-screen bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-600"></div>
        </div>
      </CustomerLayout>
    );
  }

  // ✅ FIX: Tính toán total TRONG render để nó tự động update khi discount thay đổi
  const subtotal = summary.subtotal;
  const totalAfterDiscount = subtotal - discount;
  const tax = totalAfterDiscount * 0.1;
  const finalTotal = totalAfterDiscount + tax;

  return (
    <CustomerLayout>
      <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 py-8 min-h-screen">
        <div className="max-w-3xl mx-auto px-4">
          <h1 className="text-3xl font-bold text-slate-800 mb-8">Checkout</h1>

          <div className="bg-blue-50/50 rounded-lg shadow-sm p-6 mb-6">
            <h2 className="text-xl font-semibold text-slate-800 mb-4">Order Summary</h2>

            <div className="space-y-3 mb-6">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal ({summary.totalItems} items)</span>
                <span>{formatPrice(subtotal)}</span>
              </div>

              {appliedCoupon && (
                <div className="flex justify-between text-green-400">
                  <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4" />
                    <span>Discount ({appliedCoupon.code})</span>
                  </div>
                  <span>-{formatPrice(discount)}</span>
                </div>
              )}

              <div className="flex justify-between text-slate-600">
                <span>Subtotal after discount</span>
                <span>{formatPrice(totalAfterDiscount)}</span>
              </div>

              <div className="flex justify-between text-slate-600">
                <span>Tax (10%)</span>
                <span>{formatPrice(tax)}</span>
              </div>

              <div className="border-t border-gray-600 pt-3 flex justify-between text-xl font-bold text-slate-800">
                <span>Total</span>
                <span>{formatPrice(finalTotal)}</span>
              </div>
            </div>

            {/* Coupon Section */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-3">
                <label className="block text-sm font-medium text-slate-600">Coupon Code</label>
                <button
                  onClick={() => setShowCoupons(!showCoupons)}
                  className="text-blue-400 text-sm hover:text-purple-300 flex items-center gap-1"
                >
                  {showCoupons ? (
                    <>
                      <ChevronUp className="w-4 h-4" />
                      Ẩn mã giảm giá
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-4 h-4" />
                      Xem mã giảm giá có sẵn
                    </>
                  )}
                </button>
              </div>

              {/* Available Coupons List */}
              {showCoupons && (
                <div className="mb-4 space-y-2 max-h-64 overflow-y-auto border border-gray-600 rounded-lg p-3 bg-sky-50/50">
                  {loadingCoupons ? (
                    <div className="text-center py-4">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-600 mx-auto"></div>
                    </div>
                  ) : availableCoupons.length > 0 ? (
                    availableCoupons.map((coupon) => (
                      <div
                        key={coupon._id}
                        className={`border rounded-lg p-3 cursor-pointer transition ${
                          couponCode === coupon.code
                            ? 'border-purple-500 bg-purple-900/30'
                            : 'border-gray-600 hover:border-blue-400 hover:bg-blue-50/50'
                        } ${!coupon.canUse ? 'opacity-50 cursor-not-allowed' : ''}`}
                        onClick={() => coupon.canUse && handleApplyCoupon(coupon.code)}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <Tag className="w-4 h-4 text-blue-400" />
                              <span className="font-semibold text-slate-800">{coupon.code}</span>
                              <span className="text-sm text-blue-400 font-medium">
                                {calculateDiscountPercent(coupon)} OFF
                              </span>
                            </div>
                            <p className="text-sm text-slate-700">
                              Đơn tối thiểu: {formatPrice(coupon.minOrderValue)}
                            </p>
                            {coupon.maxDiscount && (
                              <p className="text-sm text-slate-700">
                                Giảm tối đa: {formatPrice(coupon.maxDiscount)}
                              </p>
                            )}
                            <p className="text-xs text-gray-500 mt-1">
                              HSD: {formatDate(coupon.validTo)}
                            </p>
                            {!coupon.canUse && (
                              <p className="text-xs text-red-400 mt-1">
                                {coupon.userUsedCount >= coupon.usageLimit
                                  ? 'Bạn đã sử dụng hết mã này'
                                  : 'Mã đã hết lượt sử dụng'}
                              </p>
                            )}
                          </div>
                          {coupon.canUse && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleApplyCoupon(coupon.code);
                              }}
                              className="ml-2 px-3 py-1 bg-cyan-600 text-slate-800 text-sm rounded hover:bg-purple-700 transition"
                            >
                              Áp dụng
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-4 text-slate-700">
                      Không có mã giảm giá khả dụng
                    </div>
                  )}
                </div>
              )}

              {/* Manual Coupon Input */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="Nhập mã giảm giá"
                  className="flex-1 px-4 py-2 border border-gray-600 bg-sky-50/50 text-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  disabled={!!appliedCoupon}
                />
                {appliedCoupon ? (
                  <button
                    onClick={handleRemoveCoupon}
                    className="px-6 py-2 bg-rose-600 text-slate-800 rounded-lg hover:bg-red-700"
                  >
                    Xóa
                  </button>
                ) : (
                  <button
                    onClick={() => handleApplyCoupon()}
                    className="px-6 py-2 bg-cyan-600 text-slate-800 rounded-lg hover:bg-purple-700"
                  >
                    Áp dụng
                  </button>
                )}
              </div>

              {appliedCoupon && (
                <div className="mt-2 p-3 bg-green-900/30 border border-green-600 rounded-lg">
                  <div className="flex items-center gap-2 text-green-400">
                    <Tag className="w-4 h-4" />
                    <span className="text-sm font-medium">
                      Đã áp dụng mã <strong>{appliedCoupon.code}</strong> - Giảm {formatPrice(discount)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Payment Method */}
          <div className="bg-blue-50/50 rounded-lg shadow-sm p-6 mb-6">
            <h2 className="text-xl font-semibold text-slate-800 mb-4">Payment Method</h2>

            <div className="border-2 border-cyan-600 rounded-lg p-4 bg-purple-900/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CreditCard className="w-6 h-6 text-blue-400" />
                  <div>
                    <p className="font-semibold text-slate-800">Vietcombank QR</p>
                    <p className="text-sm text-slate-700">Pay with Vietcombank QR Code</p>
                  </div>
                </div>
                <input type="radio" checked readOnly className="w-5 h-5 text-cyan-600" />
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 text-sm text-slate-700">
              <Shield className="w-4 h-4" />
              <span>Your payment information is secure and encrypted</span>
            </div>
          </div>

          {/* Place Order Button */}
          <button
            onClick={handleCreateOrder}
            disabled={loading}
            className="w-full py-4 bg-cyan-600 text-slate-800 rounded-lg hover:bg-purple-700 font-semibold text-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Processing...' : 'Place Order'}
          </button>

          <p className="text-center text-sm text-slate-700 mt-4">
            By placing your order, you agree to our Terms of Service and Privacy Policy
          </p>
        </div>
      </div>
    </CustomerLayout>
  );
};

export default Checkout;