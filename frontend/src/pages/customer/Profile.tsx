//pages/customer/Profile.tsx
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Phone, MapPin, Calendar, Camera, Lock, Save, X } from 'lucide-react';
import apiClient from '../../utils/axios';
import RegisterAuthorModal from '../../components/author/RegisterAuthorModal';
import CustomerLayout from '../../layouts/CustomerLayout';

interface UserProfile {
    _id: string;
    name: string;
    email: string;
    phone?: string;
    address?: string;
    avatar?: string;
    dateOfBirth?: string;
    createdAt: string;
}

const Profile: React.FC = () => {
    const navigate = useNavigate();
    const [user, setUser] = useState<UserProfile | null>(null);
    const [showProfileMenu, setShowProfileMenu] = useState(false);
    const [loading, setLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [showChangePassword, setShowChangePassword] = useState(false);
    const [showRegisterAuthor, setShowRegisterAuthor] = useState(false);
    const [isAuthor, setIsAuthor] = useState(false);
    const [error, setError] = useState<string>('');

    // Form states
    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        address: '',
        dateOfBirth: ''
    });

    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });

    const [avatarFile, setAvatarFile] = useState<File | null>(null);
    const [avatarPreview, setAvatarPreview] = useState<string>('');

    useEffect(() => {
        loadUserProfile();

        const handleStorageChange = () => {
            const userData = localStorage.getItem('user');
            if (userData) {
                const parsedUser = JSON.parse(userData);
                setIsAuthor(parsedUser.role === 'author');
            }
        };

        window.addEventListener('storage', handleStorageChange);

        window.addEventListener('userUpdated', handleStorageChange);

        return () => {
            window.removeEventListener('storage', handleStorageChange);
            window.removeEventListener('userUpdated', handleStorageChange);
        };
    }, []);

    const loadUserProfile = async () => {
        try {
            const response = await apiClient.get('/users/profile');
            if (response.data.success) {
                const userData = response.data.data;
                
                // ✅ Xử lý URL avatar đầy đủ ngay khi load
                const avatarUrl = userData.avatar 
                    ? (userData.avatar.startsWith('http') 
                        ? userData.avatar 
                        : `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}${userData.avatar}`)
                    : '';
                
                // Cập nhật user data với avatar URL đầy đủ
                setUser({
                    ...userData,
                    avatar: avatarUrl
                });
                
                setIsAuthor(userData.role === 'author');
                
                const storedUser = localStorage.getItem('user');
                if (storedUser) {
                    const parsed = JSON.parse(storedUser);
                    parsed.role = userData.role;
                    parsed.avatar = avatarUrl; // Cập nhật avatar vào localStorage
                    localStorage.setItem('user', JSON.stringify(parsed));
                }
                
                setFormData({
                    name: userData.name || '',
                    phone: userData.phone || '',
                    address: userData.address || '',
                    dateOfBirth: userData.dateOfBirth ? new Date(userData.dateOfBirth).toISOString().split('T')[0] : ''
                });
                
                // ✅ Set avatar preview với URL đầy đủ
                setAvatarPreview(avatarUrl);
            }
        } catch (error) {
            console.error('Error loading profile:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setPasswordData({
            ...passwordData,
            [e.target.name]: e.target.value
        });
    };

    const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setAvatarFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setAvatarPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleUpdateProfile = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            setError('');

            const updateData = new FormData();
            updateData.append('name', formData.name.trim());
            updateData.append('phone', formData.phone.trim());
            updateData.append('address', formData.address.trim());
            updateData.append('dateOfBirth', formData.dateOfBirth);

            if (avatarFile) {
                updateData.append('avatar', avatarFile);
            }

            const response = await apiClient.put('/users/profile', updateData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });

            if (response.data.success) {
                const updatedUser = response.data.data;

                console.log('Updated user from API:', updatedUser);

                // ✅ Xử lý URL avatar từ backend
                const newAvatarUrl = updatedUser.avatar 
                    ? (updatedUser.avatar.startsWith('http') 
                        ? updatedUser.avatar 
                        : `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}${updatedUser.avatar}`)
                    : '';

                // ✅ Cập nhật avatar preview ngay lập tức với URL đầy đủ
                setAvatarPreview(newAvatarUrl);

                // Cập nhật state user
                setUser({
                    ...updatedUser,
                    avatar: newAvatarUrl
                });

                // Cập nhật formData
                setFormData({
                    name: updatedUser.name || '',
                    phone: updatedUser.phone || '',
                    address: updatedUser.address || '',
                    dateOfBirth: updatedUser.dateOfBirth ? new Date(updatedUser.dateOfBirth).toISOString().split('T')[0] : ''
                });

                setAvatarFile(null);

                // Cập nhật localStorage
                const storedUser = localStorage.getItem('user');
                if (storedUser) {
                    const parsed = JSON.parse(storedUser);
                    const updated = {
                        ...parsed,
                        name: updatedUser.name,
                        avatar: newAvatarUrl,
                        phone: updatedUser.phone,
                        address: updatedUser.address,
                        dateOfBirth: updatedUser.dateOfBirth
                    };
                    localStorage.setItem('user', JSON.stringify(updated));
                }

                window.dispatchEvent(new Event('userUpdated'));

                setIsEditing(false);
                alert('Cập nhật thông tin thành công!');
            }
        } catch (error: any) {
            console.error('Update profile error:', error);

            if (error.response?.status === 401) {
                setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại');
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                setTimeout(() => navigate('/login'), 2000);
            } else {
                alert(error.response?.data?.message || 'Không thể cập nhật thông tin');
            }
        }
    };
    
    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault();

        if (passwordData.newPassword !== passwordData.confirmPassword) {
            alert('Mật khẩu mới không khớp!');
            return;
        }

        if (passwordData.newPassword.length < 6) {
            alert('Mật khẩu mới phải có ít nhất 6 ký tự!');
            return;
        }

        try {
            const response = await apiClient.put('/users/password', {
                currentPassword: passwordData.currentPassword,
                newPassword: passwordData.newPassword
            });

            if (response.data.success) {
                setShowChangePassword(false);
                setPasswordData({
                    currentPassword: '',
                    newPassword: '',
                    confirmPassword: ''
                });
                alert('Đổi mật khẩu thành công!');
            }
        } catch (error: any) {
            alert(error.response?.data?.message || 'Không thể đổi mật khẩu');
        }
    };

    if (loading) {
        return (
            <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    if (!user) {
        return (
            <CustomerLayout>
                <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 flex items-center justify-center min-h-screen">
                    <div className="text-center">
                        <h2 className="text-2xl font-bold text-slate-700  mb-4">Không thể tải thông tin</h2>
                        <Link to="/home" className="text-blue-500 hover:text-blue-600">
                            Quay lại trang chủ
                        </Link>
                    </div>
                </div>
            </CustomerLayout>

        );
    }

    return (
        <CustomerLayout>
            <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 min-h-screen">
                {/* Main Content */}
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    {/* Breadcrumb */}
                    <nav className="flex items-center gap-2 text-sm text-slate-300mb-6">
                        <Link to="/home" className="hover:text-blue-600">Trang chủ</Link>
                        <span>/</span>
                        <span className="text-slate-700 ">Hồ sơ cá nhân</span>
                    </nav>

                    <div className="grid lg:grid-cols-3 gap-6">
                        {/* Sidebar */}
                        <div className="lg:col-span-1">
                            <div className="bg-blue-50/50 backdrop-blur-sm rounded-xl p-6 sticky top-24">
                                {/* Avatar */}
                                <div className="text-center mb-6">
                                    <div className="relative inline-block">
                                        <img
                                            src={avatarPreview || user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}`}
                                            alt="Avatar"
                                            className="w-32 h-32 rounded-full border-4 border-blue-300 mx-auto"
                                        />
                                        {isEditing && (
                                            <label className="absolute bottom-0 right-0 bg-blue-600 p-2 rounded-full cursor-pointer hover:bg-cyan-600 transition">
                                                <Camera className="w-5 h-5 text-slate-700 " />
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={handleAvatarChange}
                                                    className="hidden"
                                                />
                                            </label>
                                        )}
                                    </div>
                                    <h2 className="text-xl font-bold text-slate-700  mt-4">{user.name}</h2>
                                    <p className="text-slate-300text-sm">{user.email}</p>
                                    <div className="flex items-center justify-center gap-1 text-slate-700 /60 text-xs mt-2">
                                        <Calendar className="w-4 h-4" />
                                        <span>Tham gia {new Date(user.createdAt).toLocaleDateString('vi-VN')}</span>
                                    </div>
                                </div>

                                {/* Menu */}
                                <div className="space-y-2">
                                    <button
                                        onClick={() => {
                                            setIsEditing(true);
                                            setShowChangePassword(false);
                                        }}
                                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${isEditing && !showChangePassword
                                            ? 'bg-blue-600 text-slate-700 '
                                            : 'text-slate-700  hover:bg-blue-50/50'
                                            }`}
                                    >
                                        <User className="w-5 h-5" />
                                        <span>Chỉnh sửa thông tin</span>
                                    </button>
                                    <button
                                        onClick={() => {
                                            setShowChangePassword(true);
                                            setIsEditing(false);
                                        }}
                                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${showChangePassword
                                            ? 'bg-blue-600 text-slate-700 '
                                            : 'text-slate-700  hover:bg-blue-50/50'
                                            }`}
                                    >
                                        <Lock className="w-5 h-5" />
                                        <span>Đổi mật khẩu</span>
                                    </button>
                                    {isAuthor ? (
                                        <Link
                                            to="/author/dashboard"
                                            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-slate-700  hover:bg-blue-50/50 transition"
                                            onClick={() => setShowProfileMenu(false)}
                                        >
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                            </svg>
                                            <span>Trang tác giả</span>
                                        </Link>
                                    ) : (
                                        <button
                                            onClick={() => {
                                                setShowRegisterAuthor(true);
                                                setShowProfileMenu(false);
                                            }}
                                            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-slate-700  hover:bg-blue-50/50 transition"
                                        >
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                            </svg>
                                            <span>Trở thành tác giả</span>
                                        </button>
                                    )}
                                    <Link
                                        to="/orders"
                                        className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-slate-700  hover:bg-blue-50/50 transition"
                                    >
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                                        </svg>
                                        <span>Đơn hàng của tôi</span>
                                    </Link>
                                    <Link
                                        to="/library"
                                        className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-slate-700  hover:bg-blue-50/50 transition"
                                    >
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                        </svg>
                                        <span>Thư viện</span>
                                    </Link>
                                </div>
                            </div>
                        </div>

                        {/* Main Content */}
                        <div className="lg:col-span-2">
                            {!isEditing && !showChangePassword && (
                                <div className="bg-blue-50/50 backdrop-blur-sm rounded-xl p-6">
                                    <div className="flex items-center justify-between mb-6">
                                        <h3 className="text-2xl font-bold text-slate-700 ">Thông tin cá nhân</h3>
                                        <button
                                            onClick={() => setIsEditing(true)}
                                            className="px-4 py-2 bg-blue-600 text-slate-700  rounded-lg hover:bg-cyan-600 transition flex items-center gap-2"
                                        >
                                            <User className="w-4 h-4" />
                                            Chỉnh sửa
                                        </button>
                                    </div>

                                    <div className="space-y-4">
                                        <div className="flex items-start gap-4 p-4 bg-blue-50 rounded-lg">
                                            <User className="w-5 h-5 text-blue-500 mt-1" />
                                            <div>
                                                <p className="text-slate-700 /60 text-sm mb-1">Họ và tên</p>
                                                <p className="text-slate-700  font-medium">{user.name}</p>
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-4 p-4 bg-blue-50 rounded-lg">
                                            <Mail className="w-5 h-5 text-blue-500 mt-1" />
                                            <div>
                                                <p className="text-slate-700 /60 text-sm mb-1">Email</p>
                                                <p className="text-slate-700  font-medium">{user.email}</p>
                                            </div>
                                        </div>

                                        {/* ✅ SỬA: Hiển thị phone bất kể có giá trị hay không */}
                                        <div className="flex items-start gap-4 p-4 bg-blue-50 rounded-lg">
                                            <Phone className="w-5 h-5 text-blue-500 mt-1" />
                                            <div>
                                                <p className="text-slate-700 /60 text-sm mb-1">Số điện thoại</p>
                                                <p className="text-slate-700  font-medium">
                                                    {user.phone && user.phone.trim() !== '' ? user.phone : 'Chưa cập nhật'}
                                                </p>
                                            </div>
                                        </div>

                                        {/* ✅ SỬA: Hiển thị address bất kể có giá trị hay không */}
                                        <div className="flex items-start gap-4 p-4 bg-blue-50 rounded-lg">
                                            <MapPin className="w-5 h-5 text-blue-500 mt-1" />
                                            <div>
                                                <p className="text-slate-700 /60 text-sm mb-1">Địa chỉ</p>
                                                <p className="text-slate-700  font-medium">
                                                    {user.address && user.address.trim() !== '' ? user.address : 'Chưa cập nhật'}
                                                </p>
                                            </div>
                                        </div>

                                        {/* ✅ SỬA: Hiển thị dateOfBirth bất kể có giá trị hay không */}
                                        <div className="flex items-start gap-4 p-4 bg-blue-50 rounded-lg">
                                            <Calendar className="w-5 h-5 text-blue-500 mt-1" />
                                            <div>
                                                <p className="text-slate-700 /60 text-sm mb-1">Ngày sinh</p>
                                                <p className="text-slate-700  font-medium">
                                                    {user.dateOfBirth
                                                        ? new Date(user.dateOfBirth).toLocaleDateString('vi-VN')
                                                        : 'Chưa cập nhật'
                                                    }
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                            {isEditing && (
                                <div className="bg-blue-50/50 backdrop-blur-sm rounded-xl p-6">
                                    <div className="flex items-center justify-between mb-6">
                                        <h3 className="text-2xl font-bold text-slate-700 ">Chỉnh sửa thông tin</h3>
                                        <button
                                            onClick={() => {
                                                setIsEditing(false);
                                                setAvatarPreview(user.avatar || '');
                                                setAvatarFile(null);
                                            }}
                                            className="text-slate-300hover:text-blue-600"
                                        >
                                            <X className="w-6 h-6" />
                                        </button>
                                    </div>

                                    <form onSubmit={handleUpdateProfile} className="space-y-4">
                                        <div>
                                            <label className="block text-slate-700 /80 text-sm font-medium mb-2">
                                                Họ và tên
                                            </label>
                                            <input
                                                type="text"
                                                name="name"
                                                value={formData.name}
                                                onChange={handleInputChange}
                                                className="w-full px-4 py-3 bg-blue-50/50 border border-blue-300 rounded-lg text-slate-700  placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                required
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-slate-700 /80 text-sm font-medium mb-2">
                                                Số điện thoại
                                            </label>
                                            <input
                                                type="tel"
                                                name="phone"
                                                value={formData.phone}
                                                onChange={handleInputChange}
                                                className="w-full px-4 py-3 bg-blue-50/50 border border-blue-300 rounded-lg text-slate-700  placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-slate-700 /80 text-sm font-medium mb-2">
                                                Địa chỉ
                                            </label>
                                            <textarea
                                                name="address"
                                                value={formData.address}
                                                onChange={handleInputChange}
                                                rows={3}
                                                className="w-full px-4 py-3 bg-blue-50/50 border border-blue-300 rounded-lg text-slate-700  placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-slate-700 /80 text-sm font-medium mb-2">
                                                Ngày sinh
                                            </label>
                                            <input
                                                type="date"
                                                name="dateOfBirth"
                                                value={formData.dateOfBirth}
                                                onChange={handleInputChange}
                                                className="w-full px-4 py-3 bg-blue-50/50 border border-blue-300 rounded-lg text-slate-700  placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            />
                                        </div>

                                        <div className="flex gap-3 pt-4">
                                            <button
                                                type="submit"
                                                className="flex-1 py-3 bg-blue-600 text-slate-700  rounded-lg hover:bg-cyan-600 transition font-semibold flex items-center justify-center gap-2"
                                            >
                                                <Save className="w-5 h-5" />
                                                Lưu thay đổi
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setIsEditing(false);
                                                    setAvatarPreview(user.avatar || '');
                                                    setAvatarFile(null);
                                                }}
                                                className="px-6 py-3 bg-blue-50/50 text-slate-700  rounded-lg hover:bg-slate-300 transition font-semibold"
                                            >
                                                Hủy
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            )}

                            {showChangePassword && (
                                <div className="bg-blue-50/50 backdrop-blur-sm rounded-xl p-6">
                                    <div className="flex items-center justify-between mb-6">
                                        <h3 className="text-2xl font-bold text-slate-700 ">Đổi mật khẩu</h3>
                                        <button
                                            onClick={() => setShowChangePassword(false)}
                                            className="text-slate-300hover:text-blue-600"
                                        >
                                            <X className="w-6 h-6" />
                                        </button>
                                    </div>

                                    <form onSubmit={handleChangePassword} className="space-y-4">
                                        <div>
                                            <label className="block text-slate-700 /80 text-sm font-medium mb-2">
                                                Mật khẩu hiện tại
                                            </label>
                                            <input
                                                type="password"
                                                name="currentPassword"
                                                value={passwordData.currentPassword}
                                                onChange={handlePasswordChange}
                                                className="w-full px-4 py-3 bg-blue-50/50 border border-blue-300 rounded-lg text-slate-700  placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                required
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-slate-700 /80 text-sm font-medium mb-2">
                                                Mật khẩu mới
                                            </label>
                                            <input
                                                type="password"
                                                name="newPassword"
                                                value={passwordData.newPassword}
                                                onChange={handlePasswordChange}
                                                className="w-full px-4 py-3 bg-blue-50/50 border border-blue-300 rounded-lg text-slate-700  placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                required
                                                minLength={6}
                                            />
                                            <p className="text-slate-700 /60 text-xs mt-1">Mật khẩu phải có ít nhất 6 ký tự</p>
                                        </div>

                                        <div>
                                            <label className="block text-slate-700 /80 text-sm font-medium mb-2">
                                                Xác nhận mật khẩu mới
                                            </label>
                                            <input
                                                type="password"
                                                name="confirmPassword"
                                                value={passwordData.confirmPassword}
                                                onChange={handlePasswordChange}
                                                className="w-full px-4 py-3 bg-blue-50/50 border border-blue-300 rounded-lg text-slate-700  placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                required
                                            />
                                        </div>

                                        <div className="flex gap-3 pt-4">
                                            <button
                                                type="submit"
                                                className="flex-1 py-3 bg-blue-600 text-slate-700  rounded-lg hover:bg-cyan-600 transition font-semibold flex items-center justify-center gap-2"
                                            >
                                                <Lock className="w-5 h-5" />
                                                Đổi mật khẩu
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setShowChangePassword(false);
                                                    setPasswordData({
                                                        currentPassword: '',
                                                        newPassword: '',
                                                        confirmPassword: ''
                                                    });
                                                }}
                                                className="px-6 py-3 bg-blue-50/50 text-slate-700  rounded-lg hover:bg-slate-300 transition font-semibold"
                                            >
                                                Hủy
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <RegisterAuthorModal
                    isOpen={showRegisterAuthor}
                    onClose={() => setShowRegisterAuthor(false)}
                    onSuccess={() => {
                        navigate('/author/dashboard');
                    }}
                />

            </div>
        </CustomerLayout>
    );
};

export default Profile;
