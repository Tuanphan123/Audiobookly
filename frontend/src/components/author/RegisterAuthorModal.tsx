import { useState } from 'react';
import { X, BookOpen, CheckCircle } from 'lucide-react';
import AuthorService from '../../services/AuthorService';
import { toast } from '../../utils/toast';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

const RegisterAuthorModal = ({ isOpen, onClose, onSuccess }: Props) => {
    const [loading, setLoading] = useState(false);

    const handleRegister = async () => {
        setLoading(true);
        try {
            const response = await AuthorService.registerAuthor();
            toast.success('Successfully registered as author!');

            if (response.data?.user) {
                localStorage.setItem('user', JSON.stringify(response.data.user));
                window.dispatchEvent(new Event('userUpdated'));
            }

            onSuccess();
            onClose();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8" onClick={(e) => e.stopPropagation()}>
                <div className="flex justify-between items-start mb-6">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                            <BookOpen className="w-6 h-6 text-purple-600" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900">Trở thành Tác Giả</h2>
                            <p className="text-sm text-gray-500">Chia sẻ sách nói của bạn với mọi người</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="space-y-4 mb-6">
                    <div className="flex items-start gap-3">
                        <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                        <div>
                            <h3 className="font-medium text-gray-900">Đăng tải sách nói</h3>
                            <p className="text-sm text-gray-600">Chia sẻ nội dung với hàng ngàn người nghe</p>
                        </div>
                    </div>
                    <div className="flex items-start gap-3">
                        <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                        <div>
                            <h3 className="font-medium text-gray-900">Kiếm thu nhập</h3>
                            <p className="text-sm text-gray-600">Nhận tiền từ mỗi lượt mua sách nói của bạn</p>
                        </div>
                    </div>
                    <div className="flex items-start gap-3">
                        <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                        <div>
                            <h3 className="font-medium text-gray-900">Xây dựng khán giả</h3>
                            <p className="text-sm text-gray-600">Kết nối với độc giả và phát triển lượng fan</p>
                        </div>
                    </div>
                </div>

                <div className="flex gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 px-6 py-3 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition"
                    >
                        Hủy
                    </button>
                    <button
                        onClick={handleRegister}
                        disabled={loading}
                        className="flex-1 px-6 py-3 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 disabled:opacity-50 transition"
                    >
                        {loading ? 'Đang đăng ký...' : 'Đăng ký ngay'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default RegisterAuthorModal;

