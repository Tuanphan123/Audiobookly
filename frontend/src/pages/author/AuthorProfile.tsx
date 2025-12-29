import { useState, useEffect } from 'react';
import { Save, Facebook, Twitter, Instagram, Globe, Upload, Eye, User, Phone, MapPin, Calendar, Award, BookOpen } from 'lucide-react';
import AuthorService from '../../services/AuthorService';
import { toast } from '../../utils/toast';
import { Author } from '../../types/Author';

const AuthorProfile = () => {
    const [author, setAuthor] = useState<Author | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [activeTab, setActiveTab] = useState<'profile' | 'social' | 'bank'>('profile');
    const [avatarPreview, setAvatarPreview] = useState<string>('');
    const [avatarFile, setAvatarFile] = useState<File | null>(null);

    const [formData, setFormData] = useState({
        bio: '',
        facebook: '',
        twitter: '',
        instagram: '',
        website: '',
        bankName: '',
        accountNumber: '',
        accountHolder: '',
        phone: '',
        location: '',
        specialization: '',
        yearsOfExperience: ''
    });

    useEffect(() => {
        loadProfile();
    }, []);

    const loadProfile = async () => {
        try {
            setLoading(true);
            const data = await AuthorService.getProfile();
            console.log('📥 Profile data loaded:', data);

            setAuthor(data);

            const newFormData = {
                bio: data.bio || '',
                facebook: data.socialLinks?.facebook || '',
                twitter: data.socialLinks?.twitter || '',
                instagram: data.socialLinks?.instagram || '',
                website: data.socialLinks?.website || '',
                bankName: data.bankAccount?.bankName || '',
                accountNumber: data.bankAccount?.accountNumber || '',
                accountHolder: data.bankAccount?.accountHolder || '',
                phone: data.phone || '',
                location: data.location || '',
                specialization: data.specialization || '',
                yearsOfExperience: data.yearsOfExperience?.toString() || ''
            };

            setFormData(newFormData);

            if (data.userId?.avatar) {
                const avatarUrl = `${import.meta.env.VITE_API_URL}${data.userId.avatar}?t=${Date.now()}`;
                setAvatarPreview(avatarUrl);
            } else {
                setAvatarPreview('');
            }
        } catch (error: any) {
            console.error('❌ Load profile error:', error);
            toast.error('Failed to load profile');
        } finally {
            setLoading(false);
        }
    };

    const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                toast.error('File size must be less than 5MB');
                return;
            }

            setAvatarFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setAvatarPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);

        try {
            if (avatarFile) {
                const avatarFormData = new FormData();
                avatarFormData.append('avatar', avatarFile);
                await AuthorService.uploadAvatar(avatarFormData);
            }

            await AuthorService.updateProfile(formData);
            toast.success('Profile updated successfully');

            setAvatarFile(null);
            await loadProfile();
            window.scrollTo({ top: 0, behavior: 'smooth' });

        } catch (error: any) {
            console.error('❌ Save error:', error);
            toast.error(error.response?.data?.message || 'Failed to update profile');
        } finally {
            setSaving(false);
        }
    };

    const handleCancel = () => {
        loadProfile();
        setAvatarFile(null);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
            </div>
        );
    }

    const avatarUrl = avatarPreview || `https://ui-avatars.com/api/?name=${encodeURIComponent(author?.userId?.name || 'User')}`;

    // ✅ FIX: Encode author name for URL
    const publicProfileUrl = author?.userId?.name
        ? `/authors/${encodeURIComponent(author.userId.name)}`
        : '#';

    return (
        <div className="max-w-5xl mx-auto">
            {/* Header with Stats */}
            <div className="bg-gradient-to-r from-purple-600 to-indigo-600 rounded-xl shadow-lg p-8 mb-6 text-white">
                <div className="flex items-start gap-6">
                    <div className="flex-shrink-0 relative">
                        <img
                            key={avatarUrl}
                            src={avatarUrl}
                            alt="Avatar"
                            className="w-32 h-32 rounded-full border-4 border-white shadow-xl object-cover"
                            onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(author?.userId?.name || 'User')}`;
                            }}
                        />
                        <label className="absolute bottom-0 right-0 w-10 h-10 bg-white rounded-full flex items-center justify-center cursor-pointer hover:bg-gray-100 transition shadow-lg">
                            <Upload className="w-5 h-5 text-purple-600" />
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleAvatarChange}
                                className="hidden"
                            />
                        </label>
                    </div>

                    <div className="flex-1">
                        <h1 className="text-3xl font-bold mb-2">{author?.userId?.name}</h1>
                        <p className="text-purple-100 mb-4">{author?.userId?.email}</p>

                        <div className="grid grid-cols-4 gap-4">
                            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3 text-center">
                                <div className="text-2xl font-bold">{author?.stats?.totalAudiobooks || 0}</div>
                                <div className="text-sm text-purple-100">Audiobooks</div>
                            </div>
                            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3 text-center">
                                <div className="text-2xl font-bold">{author?.stats?.totalFollowers || 0}</div>
                                <div className="text-sm text-purple-100">Followers</div>
                            </div>
                            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3 text-center">
                                <div className="text-2xl font-bold">{author?.stats?.totalListens || 0}</div>
                                <div className="text-sm text-purple-100">Total Listens</div>
                            </div>
                            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3 text-center">
                                <div className="text-2xl font-bold">{author?.stats?.averageRating?.toFixed(1) || 0}</div>
                                <div className="text-sm text-purple-100">Avg Rating</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ✅ FIXED: Public Profile Link */}
                <div className="mt-6 pt-6 border-t border-white/20">
                    <a
                        href={publicProfileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg transition"
                        onClick={(e) => {
                            if (publicProfileUrl === '#') {
                                e.preventDefault();
                                toast.error('Không thể mở trang công khai');
                            }
                        }}
                    >
                        <Eye className="w-5 h-5" />
                        <span>Xem trang công khai của bạn</span>
                    </a>
                </div>
            </div>

            {/* Form */}
            <div className="bg-white rounded-xl shadow-sm">
                {/* Tabs */}
                <div className="border-b border-gray-200">
                    <div className="flex gap-1 p-2">
                        <button
                            onClick={() => setActiveTab('profile')}
                            className={`flex-1 py-3 px-4 rounded-lg font-medium transition ${activeTab === 'profile'
                                ? 'bg-purple-50 text-purple-600'
                                : 'text-gray-600 hover:bg-gray-50'
                                }`}
                        >
                            <User className="w-5 h-5 inline-block mr-2" />
                            Thông tin cá nhân
                        </button>
                        <button
                            onClick={() => setActiveTab('social')}
                            className={`flex-1 py-3 px-4 rounded-lg font-medium transition ${activeTab === 'social'
                                ? 'bg-purple-50 text-purple-600'
                                : 'text-gray-600 hover:bg-gray-50'
                                }`}
                        >
                            <Globe className="w-5 h-5 inline-block mr-2" />
                            Mạng xã hội
                        </button>
                        <button
                            onClick={() => setActiveTab('bank')}
                            className={`flex-1 py-3 px-4 rounded-lg font-medium transition ${activeTab === 'bank'
                                ? 'bg-purple-50 text-purple-600'
                                : 'text-gray-600 hover:bg-gray-50'
                                }`}
                        >
                            <Award className="w-5 h-5 inline-block mr-2" />
                            Thông tin ngân hàng
                        </button>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="p-6 sm:p-8">
                    {/* Profile Tab */}
                    {activeTab === 'profile' && (
                        <div className="space-y-6">
                            <div>
                                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                                    <BookOpen className="w-4 h-4" />
                                    Biography
                                </label>
                                <textarea
                                    value={formData.bio}
                                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                                    rows={6}
                                    maxLength={2000}
                                    placeholder="Giới thiệu về bản thân, kinh nghiệm, phong cách sáng tác..."
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                                />
                                <p className="text-xs text-gray-500 mt-1">{formData.bio.length}/2000 characters</p>
                            </div>

                            <div className="grid md:grid-cols-2 gap-6">
                                <div>
                                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                                        <Phone className="w-4 h-4" />
                                        Số điện thoại
                                    </label>
                                    <input
                                        type="tel"
                                        value={formData.phone}
                                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                        placeholder="+84 xxx xxx xxx"
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                    />
                                </div>

                                <div>
                                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                                        <MapPin className="w-4 h-4" />
                                        Địa chỉ
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.location}
                                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                                        placeholder="Thành phố, Quốc gia"
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                    />
                                </div>

                                <div>
                                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                                        <Award className="w-4 h-4" />
                                        Chuyên môn
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.specialization}
                                        onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                                        placeholder="VD: Văn học, Khoa học, Kinh doanh..."
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                    />
                                </div>

                                <div>
                                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                                        <Calendar className="w-4 h-4" />
                                        Số năm kinh nghiệm
                                    </label>
                                    <input
                                        type="number"
                                        value={formData.yearsOfExperience}
                                        onChange={(e) => setFormData({ ...formData, yearsOfExperience: e.target.value })}
                                        placeholder="VD: 5"
                                        min="0"
                                        max="99"
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Social Tab */}
                    {activeTab === 'social' && (
                        <div className="space-y-6">
                            <div>
                                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                                    <Facebook className="w-4 h-4" />
                                    Facebook
                                </label>
                                <input
                                    type="url"
                                    value={formData.facebook}
                                    onChange={(e) => setFormData({ ...formData, facebook: e.target.value })}
                                    placeholder="https://facebook.com/yourpage"
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                                    <Twitter className="w-4 h-4" />
                                    Twitter / X
                                </label>
                                <input
                                    type="url"
                                    value={formData.twitter}
                                    onChange={(e) => setFormData({ ...formData, twitter: e.target.value })}
                                    placeholder="https://twitter.com/yourusername"
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                                    <Instagram className="w-4 h-4" />
                                    Instagram
                                </label>
                                <input
                                    type="url"
                                    value={formData.instagram}
                                    onChange={(e) => setFormData({ ...formData, instagram: e.target.value })}
                                    placeholder="https://instagram.com/yourusername"
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                                    <Globe className="w-4 h-4" />
                                    Website
                                </label>
                                <input
                                    type="url"
                                    value={formData.website}
                                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                                    placeholder="https://yourwebsite.com"
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                />
                            </div>
                        </div>
                    )}

                    {/* Bank Tab */}
                    {activeTab === 'bank' && (
                        <div className="space-y-6">
                            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                                <p className="text-sm text-yellow-800">
                                    <strong>Lưu ý:</strong> Thông tin ngân hàng được sử dụng để thanh toán doanh thu từ audiobook của bạn.
                                    Vui lòng cung cấp thông tin chính xác.
                                </p>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Tên ngân hàng
                                </label>
                                <input
                                    type="text"
                                    value={formData.bankName}
                                    onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                                    placeholder="VD: Vietcombank, Techcombank, ACB..."
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Số tài khoản
                                </label>
                                <input
                                    type="text"
                                    value={formData.accountNumber}
                                    onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value })}
                                    placeholder="1234567890"
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Tên chủ tài khoản
                                </label>
                                <input
                                    type="text"
                                    value={formData.accountHolder}
                                    onChange={(e) => setFormData({ ...formData, accountHolder: e.target.value })}
                                    placeholder="NGUYEN VAN A (viết hoa, không dấu)"
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                />
                                <p className="text-xs text-gray-500 mt-1">
                                    * Vui lòng nhập đúng như trên thẻ ngân hàng (IN HOA, KHÔNG DẤU)
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Submit Buttons */}
                    <div className="flex justify-end gap-3 pt-6 border-t mt-8">
                        <button
                            type="button"
                            onClick={handleCancel}
                            disabled={saving}
                            className="px-6 py-3 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition disabled:opacity-50"
                        >
                            Hủy
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg font-medium hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 transition flex items-center gap-2"
                        >
                            <Save className="w-5 h-5" />
                            {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AuthorProfile;