import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import apiClient from '../../utils/axios';
import CustomerLayout from '../../layouts/CustomerLayout';

interface QRData {
  qrCode: string;
  orderId: string;
  orderNumber: string;
  total: number;
  bankInfo?: {
    accountNo: string;
    accountName: string;
    bankName: string;
    description: string;
  };
}

const VietcombankQRPayment = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId');

  const [qrData, setQrData] = useState<QRData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [orderStatus, setOrderStatus] = useState('pending');
  const [timeLeft, setTimeLeft] = useState(900); // 15 phút

  const pollingInterval = useRef<number | null>(null);
  const timerInterval = useRef<number | null>(null);

  useEffect(() => {
    console.log('🔍 OrderId from URL:', orderId);

    if (!orderId) {
      setError('Không tìm thấy mã đơn hàng');
      setLoading(false);
      return;
    }

    fetchPaymentQR();
    startTimer();
    startPolling();

    return () => {
      if (pollingInterval.current) clearInterval(pollingInterval.current);
      if (timerInterval.current) clearInterval(timerInterval.current);
    };
  }, [orderId]);

  const fetchPaymentQR = async () => {
    try {
      console.log('📡 Fetching QR for order:', orderId);

      // ✅ Gọi API Vietcombank
      const response = await apiClient.post('/payments/vietcombank/qr', { orderId });

      console.log('✅ QR Response:', response.data);

      if (response.data.success) {
        setQrData({
          qrCode: response.data.data.qrCode,
          orderId: response.data.data.orderId,
          orderNumber: response.data.data.orderNumber,
          total: response.data.data.total,
          bankInfo: response.data.data.bankInfo
        });
      } else {
        setError(response.data.message || 'Không thể tạo mã QR');
      }
    } catch (err: any) {
      console.error('❌ Error fetching QR:', err);
      setError(err.response?.data?.message || 'Lỗi kết nối server');
    } finally {
      setLoading(false);
    }
  };

  const startPolling = () => {
    pollingInterval.current = window.setInterval(async () => {
      try {
        const response = await apiClient.get(`/payments/order/${orderId}/status`);

        if (response.data.success) {
          const status = response.data.data.status;

          if (status === 'completed') {
            setOrderStatus('completed');
            if (pollingInterval.current) clearInterval(pollingInterval.current);
            if (timerInterval.current) clearInterval(timerInterval.current);

            setTimeout(() => {
              navigate(`/payment/success?orderId=${orderId}`, { replace: true });
            }, 2000);
          } else if (status === 'cancelled' || status === 'failed') {
            setError('Thanh toán thất bại');
            if (pollingInterval.current) clearInterval(pollingInterval.current);
            if (timerInterval.current) clearInterval(timerInterval.current);
          }
        }
      } catch (err) {
        console.error('Polling error:', err);
      }
    }, 3000);
  };

  const startTimer = () => {
    timerInterval.current = window.setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          if (timerInterval.current) clearInterval(timerInterval.current);
          if (pollingInterval.current) clearInterval(pollingInterval.current);
          setError('Hết thời gian thanh toán');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price).replace(/\s/g, '');
  }

  const handleCancel = () => {
    if (pollingInterval.current) clearInterval(pollingInterval.current);
    if (timerInterval.current) clearInterval(timerInterval.current);
    navigate('/cart', { replace: true });
  };

  const handleCompletePayment = async () => {
    try {
      setLoading(true);
      console.log('🧪 Testing payment completion for order:', orderId);

      const response = await apiClient.post('/payments/test/complete', { orderId });

      console.log('✅ Test payment response:', response.data);

      if (response.data.success) {
        setOrderStatus('completed');
        if (pollingInterval.current) clearInterval(pollingInterval.current);
        if (timerInterval.current) clearInterval(timerInterval.current);

        setTimeout(() => {
          navigate(`/payment/success?orderId=${orderId}`, { replace: true });
        }, 1000);
      }
    } catch (err: any) {
      console.error('❌ Test payment error:', err);
      alert(err.response?.data?.message || 'Lỗi khi xác nhận thanh toán');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <CustomerLayout>

        <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-600 mx-auto mb-4"></div>
            <p className="text-slate-600">Đang tạo mã thanh toán...</p>
          </div>
        </div>
      </CustomerLayout>

    );
  }

  if (error) {
    return (

      <CustomerLayout>

        <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 flex items-center justify-center px-4 min-h-screen">
          <div className="max-w-md w-full bg-white rounded-lg shadow-2xl shadow-black/50 p-8 text-center">
            <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-white mb-2">Lỗi thanh toán</h2>
            <p className="text-slate-600 mb-6">{error}</p>
            <button
              onClick={handleCancel}
              className="w-full py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-semibold"
            >
              Quay lại giỏ hàng
            </button>
          </div>
        </div>
      </CustomerLayout>

    );
  }

  if (orderStatus === 'completed') {
    return (
      <CustomerLayout>

        <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 flex items-center justify-center px-4 min-h-screen">
          <div className="max-w-md w-full bg-white rounded-lg shadow-2xl shadow-black/50 p-8 text-center">
            <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
              <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Thanh toán thành công!</h2>
            <p className="text-slate-600 mb-4">Đang chuyển hướng...</p>
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-600 mx-auto"></div>
          </div>
        </div>
      </CustomerLayout>

    );
  }

  if (!qrData) {
    return (
      <CustomerLayout>

        <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 flex items-center justify-center min-h-screen">
          <div className="text-center">
            <p className="text-slate-600">Đang tải thông tin thanh toán...</p>
          </div>
        </div>
      </CustomerLayout>

    );
  }

  return (
    <CustomerLayout>

      <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 py-8 px-4 min-h-screen">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-full shadow-2xl shadow-black/50 mb-4">
              <span className="text-3xl">🏦</span>
            </div>
            <h1 className="text-3xl font-bold text-slate-800 mb-2">Thanh toán Vietcombank</h1>
            <p className="text-slate-600">Quét mã QR để hoàn tất thanh toán</p>
          </div>

          {/* Main Card */}
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
            {/* Timer */}
            <div className="bg-gradient-to-r from-cyan-600 to-cyan-600 p-4 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="font-medium">Thời gian còn lại:</span>
                </div>
                <span className="text-2xl font-bold">{formatTime(timeLeft)}</span>
              </div>
              <div className="mt-2 bg-white/20 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-white h-full transition-all duration-1000"
                  style={{ width: `${(timeLeft / 900) * 100}%` }}
                ></div>
              </div>
            </div>

            <div className="p-8">
              {/* QR Code */}
              <div className="flex justify-center mb-6">
                <div className="bg-white p-6 rounded-2xl shadow-2xl shadow-black/50 border-4 border-slate-700">
                  <img
                    src={qrData.qrCode}
                    alt="Vietcombank QR Code"
                    className="w-64 h-64 object-contain"
                    onError={(e) => {
                      console.error('❌ QR image load failed');
                      e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="256" height="256"%3E%3Crect width="256" height="256" fill="%23f3f4f6"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dy=".3em" fill="%236b7280" font-size="16"%3EQR Code%3C/text%3E%3C/svg%3E';
                    }}
                  />
                </div>
              </div>

              {/* Bank Info */}
              {qrData.bankInfo && (
                <div className="bg-blue-50 rounded-xl p-6 mb-6">
                  <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <svg className="w-5 h-5 text-indigo-400" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z" />
                      <path fillRule="evenodd" d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z" clipRule="evenodd" />
                    </svg>
                    Thông tin chuyển khoản
                  </h3>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Ngân hàng:</span>
                      <span className="font-semibold text-slate-800">{qrData.bankInfo.bankName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Số tài khoản:</span>
                      <span className="font-semibold text-slate-800">{qrData.bankInfo.accountNo}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Chủ tài khoản:</span>
                      <span className="font-semibold text-slate-800">{qrData.bankInfo.accountName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Nội dung:</span>
                      <span className="font-semibold text-red-600">{qrData.bankInfo.description}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Instructions */}
              <div className="bg-blue-50 rounded-xl p-6 mb-6">
                <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
                  <svg className="w-5 h-5 text-indigo-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                  Hướng dẫn thanh toán
                </h3>
                <ol className="space-y-2 text-sm text-slate-700">
                  <li className="flex items-start gap-2">
                    <span className="flex-shrink-0 w-6 h-6 bg-cyan-600 text-white rounded-full flex items-center justify-center text-xs font-bold">1</span>
                    <span>Mở app Vietcombank trên điện thoại</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="flex-shrink-0 w-6 h-6 bg-cyan-600 text-white rounded-full flex items-center justify-center text-xs font-bold">2</span>
                    <span>Chọn "Chuyển tiền" → "Quét mã QR"</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="flex-shrink-0 w-6 h-6 bg-cyan-600 text-white rounded-full flex items-center justify-center text-xs font-bold">3</span>
                    <span>Quét mã QR trên màn hình này</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="flex-shrink-0 w-6 h-6 bg-cyan-600 text-white rounded-full flex items-center justify-center text-xs font-bold">4</span>
                    <span className="text-red-600 font-semibold">⚠️ QUAN TRỌNG: Giữ nguyên nội dung chuyển khoản</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="flex-shrink-0 w-6 h-6 bg-cyan-600 text-white rounded-full flex items-center justify-center text-xs font-bold">5</span>
                    <span>Xác nhận thanh toán</span>
                  </li>
                </ol>
              </div>

              {/* Order Info */}
              <div className="border-t border-slate-700 pt-6">
                <h3 className="font-bold text-slate-800 mb-4">Thông tin đơn hàng</h3>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Mã đơn hàng:</span>
                    <span className="font-medium text-slate-800">{qrData.orderNumber}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Số tiền thanh toán:</span>
                    <span className="font-bold text-xl text-indigo-400">
                      {formatPrice(qrData.total)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Status */}
              <div className="mt-6 flex items-center justify-center gap-2 text-sm text-slate-600">
                <div className="animate-pulse w-2 h-2 bg-cyan-600 rounded-full"></div>
                <span>Đang chờ thanh toán...</span>
              </div>

              {/* Test Button */}
              <button
                onClick={handleCompletePayment}
                disabled={loading}
                className="mt-4 w-full py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {loading ? 'Đang xử lý...' : '✅ Test: Hoàn tất thanh toán'}
              </button>
            </div>
          </div>

          {/* Cancel Button */}
          <div className="mt-6 text-center">
            <button
              onClick={handleCancel}
              className="text-slate-600 hover:text-white font-medium transition-colors"
            >
              Hủy và quay lại
            </button>
          </div>

          {/* Note */}
          <div className="mt-8 bg-amber-50 border border-amber-200 rounded-lg p-4">
            <div className="flex gap-3">
              <svg className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <div className="text-sm">
                <p className="font-medium text-amber-700 mb-1">Lưu ý:</p>
                <ul className="text-amber-200 space-y-1">
                  <li>• Đơn hàng sẽ tự động cập nhật sau khi bạn chuyển khoản</li>
                  <li>• <strong>KHÔNG thay đổi</strong> nội dung chuyển khoản</li>
                  <li>• Không tắt trang này cho đến khi thanh toán hoàn tất</li>
                  <li>• Liên hệ CSKH nếu gặp vấn đề: 1900.xxxx</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </CustomerLayout>

  );
};

export default VietcombankQRPayment;
