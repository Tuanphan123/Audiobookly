import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Book, Star, Clock, TrendingUp, Award, Facebook, Twitter, Instagram,
  Globe, MapPin, User, Phone, Mail, Calendar, CreditCard, Building2,
  FileText
} from 'lucide-react';
import CustomerLayout from '../../layouts/CustomerLayout';
import apiClient from '../../utils/axios';

interface Audiobook {
  _id: string;
  title: string;
  coverImage: string;
  rating: number;
  totalReviews: number;
  totalListens: number;
  duration: number;
  price: number;
  isFree: boolean;
  genre: string;
}

interface AuthorStats {
  totalBooks: number;
  totalListens: number;
  averageRating: number;
  totalReviews: number;
}

interface AuthorPublicInfo {
  _id: string;
  name: string;
  email?: string;
  bio?: string;
  avatar?: string;
  phone?: string;
  location?: string;
  specialization?: string;
  yearsOfExperience?: number;
  socialLinks?: {
    facebook?: string;
    twitter?: string;
    instagram?: string;
    website?: string;
  };
  bankAccount?: {
    bankName?: string;
    accountNumber?: string;
    accountHolder?: string;
  };
  stats: AuthorStats;
  audiobooks: Audiobook[];
}

type TabType = 'personal' | 'social' | 'bank' | 'audiobooks';

const AuthorPublicProfile: React.FC = () => {
  const { authorName } = useParams<{ authorName: string }>();

  const [authorInfo, setAuthorInfo] = useState<AuthorPublicInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('personal');
  const [sortBy, setSortBy] = useState<'recent' | 'popular' | 'rating'>('recent');

  const loadAuthorInfo = useCallback(async () => {
    if (!authorName) {
      setError('Không tìm thấy tên tác giả trong URL');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const decodedName = decodeURIComponent(authorName);
      const response = await apiClient.get(`/audiobooks/author/${encodeURIComponent(decodedName)}`, {
        params: { sortBy }
      });

      if (response.data.success) {
        setAuthorInfo(response.data.data);
      } else {
        setError('Không tìm thấy thông tin tác giả');
      }
    } catch (error: any) {
      setError(error.response?.data?.message || 'Có lỗi xảy ra khi tải thông tin tác giả');
    } finally {
      setLoading(false);
    }
  }, [authorName, sortBy]);

  useEffect(() => {
    loadAuthorInfo();
  }, [loadAuthorInfo]);

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  if (loading) {
    return (
      <CustomerLayout>
        <div className="bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-400 mx-auto mb-4"></div>
            <p className="text-white/70">Đang tải thông tin tác giả...</p>
          </div>
        </div>
      </CustomerLayout>
    );
  }

  if (error || !authorInfo) {
    return (
      <CustomerLayout>
        <div className="bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center min-h-screen">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-white mb-4">
              {error || 'Không tìm thấy tác giả'}
            </h2>
            <p className="text-white/70 mb-6">Tác giả: {authorName ? decodeURIComponent(authorName) : 'N/A'}</p>
            <Link to="/audiobooks" className="text-indigo-300 hover:text-white">
              Quay lại danh sách
            </Link>
          </div>
        </div>
      </CustomerLayout>
    );
  }

  const avatarUrl = authorInfo.avatar
    ? `${import.meta.env.VITE_API_URL}${authorInfo.avatar}`
    : `https://ui-avatars.com/api/?name=${encodeURIComponent(authorInfo.name)}&size=256`;

  return (
    <CustomerLayout>
      <div className="bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 min-h-screen">
        {/* Breadcrumb */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <nav className="flex items-center gap-2 text-sm text-white/70">
            <Link to="/home" className="hover:text-white">Trang chủ</Link>
            <span>/</span>
            <Link to="/audiobooks" className="hover:text-white">Audiobooks</Link>
            <span>/</span>
            <span className="text-white">Tác giả: {authorInfo.name}</span>
          </nav>
        </div>

        {/* Author Header */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="bg-gradient-to-r from-indigo-900/50 to-purple-900/50 backdrop-blur-sm rounded-2xl p-8 border border-white/10 shadow-2xl">
            <div className="flex flex-col md:flex-row gap-6 items-center">
              <div className="flex-shrink-0">
                <img
                  src={avatarUrl}
                  alt={authorInfo.name}
                  className="w-32 h-32 rounded-full border-4 border-white/20 shadow-2xl object-cover"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(authorInfo.name)}&size=256`;
                  }}
                />
              </div>

              <div className="flex-1 text-center md:text-left">
                <h1 className="text-4xl font-bold text-white mb-2">{authorInfo.name}</h1>
                {authorInfo.email && (
                  <p className="text-indigo-300 mb-4">{authorInfo.email}</p>
                )}

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                  <div className="bg-white/5 backdrop-blur-sm rounded-lg p-4 border border-white/10">
                    <div className="flex items-center gap-2 text-indigo-300 mb-1">
                      <Book className="w-5 h-5" />
                      <span className="text-sm font-medium">Audiobooks</span>
                    </div>
                    <p className="text-2xl font-bold text-white">{authorInfo.stats.totalBooks}</p>
                  </div>

                  <div className="bg-white/5 backdrop-blur-sm rounded-lg p-4 border border-white/10">
                    <div className="flex items-center gap-2 text-purple-300 mb-1">
                      <TrendingUp className="w-5 h-5" />
                      <span className="text-sm font-medium">Lượt nghe</span>
                    </div>
                    <p className="text-2xl font-bold text-white">
                      {authorInfo.stats.totalListens.toLocaleString()}
                    </p>
                  </div>

                  <div className="bg-white/5 backdrop-blur-sm rounded-lg p-4 border border-white/10">
                    <div className="flex items-center gap-2 text-yellow-300 mb-1">
                      <Star className="w-5 h-5" />
                      <span className="text-sm font-medium">Đánh giá TB</span>
                    </div>
                    <p className="text-2xl font-bold text-white">
                      {authorInfo.stats.averageRating.toFixed(1)} ⭐
                    </p>
                  </div>

                  <div className="bg-white/5 backdrop-blur-sm rounded-lg p-4 border border-white/10">
                    <div className="flex items-center gap-2 text-green-300 mb-1">
                      <Award className="w-5 h-5" />
                      <span className="text-sm font-medium">Reviews</span>
                    </div>
                    <p className="text-2xl font-bold text-white">
                      {authorInfo.stats.totalReviews}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
          <div className="flex gap-2 border-b border-white/10 overflow-x-auto">
            <button
              onClick={() => setActiveTab('personal')}
              className={`px-6 py-3 font-medium transition whitespace-nowrap ${
                activeTab === 'personal'
                  ? 'text-indigo-400 border-b-2 border-indigo-400'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2">
                <User className="w-4 h-4" />
                Thông tin cá nhân
              </div>
            </button>
            <button
              onClick={() => setActiveTab('social')}
              className={`px-6 py-3 font-medium transition whitespace-nowrap ${
                activeTab === 'social'
                  ? 'text-indigo-400 border-b-2 border-indigo-400'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4" />
                Mạng xã hội
              </div>
            </button>
            <button
              onClick={() => setActiveTab('bank')}
              className={`px-6 py-3 font-medium transition whitespace-nowrap ${
                activeTab === 'bank'
                  ? 'text-indigo-400 border-b-2 border-indigo-400'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4" />
                Thông tin ngân hàng
              </div>
            </button>
            <button
              onClick={() => setActiveTab('audiobooks')}
              className={`px-6 py-3 font-medium transition whitespace-nowrap ${
                activeTab === 'audiobooks'
                  ? 'text-indigo-400 border-b-2 border-indigo-400'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2">
                <Book className="w-4 h-4" />
                Audiobooks ({authorInfo.audiobooks.length})
              </div>
            </button>
          </div>
        </div>

        {/* Tab Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
          {/* Personal Info Tab */}
          {activeTab === 'personal' && (
            <div className="bg-white/5 backdrop-blur-sm rounded-xl p-8 border border-white/10">
              <h2 className="text-2xl font-bold text-white mb-6">Thông tin cá nhân</h2>

              <div className="grid md:grid-cols-2 gap-6">
                {authorInfo.bio && (
                  <div className="md:col-span-2">
                    <div className="flex items-start gap-3">
                      <FileText className="w-5 h-5 text-indigo-300 mt-1 flex-shrink-0" />
                      <div>
                        <p className="text-sm text-white/60 mb-1">Giới thiệu</p>
                        <p className="text-white/90 leading-relaxed">{authorInfo.bio}</p>
                      </div>
                    </div>
                  </div>
                )}

                {authorInfo.phone && authorInfo.phone.trim() !== '' && (
                  <div className="flex items-start gap-3">
                    <Phone className="w-5 h-5 text-indigo-300 mt-1 flex-shrink-0" />
                    <div>
                      <p className="text-sm text-white/60 mb-1">Số điện thoại</p>
                      <p className="text-white/90">{authorInfo.phone}</p>
                    </div>
                  </div>
                )}

                {authorInfo.email && authorInfo.email.trim() !== '' && (
                  <div className="flex items-start gap-3">
                    <Mail className="w-5 h-5 text-indigo-300 mt-1 flex-shrink-0" />
                    <div>
                      <p className="text-sm text-white/60 mb-1">Email</p>
                      <p className="text-white/90">{authorInfo.email}</p>
                    </div>
                  </div>
                )}

                {authorInfo.location && authorInfo.location.trim() !== '' && (
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-indigo-300 mt-1 flex-shrink-0" />
                    <div>
                      <p className="text-sm text-white/60 mb-1">Địa chỉ</p>
                      <p className="text-white/90">{authorInfo.location}</p>
                    </div>
                  </div>
                )}

                {authorInfo.specialization && authorInfo.specialization.trim() !== '' && (
                  <div className="flex items-start gap-3">
                    <Award className="w-5 h-5 text-indigo-300 mt-1 flex-shrink-0" />
                    <div>
                      <p className="text-sm text-white/60 mb-1">Chuyên môn</p>
                      <p className="text-white/90">{authorInfo.specialization}</p>
                    </div>
                  </div>
                )}

                {authorInfo.yearsOfExperience && authorInfo.yearsOfExperience > 0 && (
                  <div className="flex items-start gap-3">
                    <Calendar className="w-5 h-5 text-indigo-300 mt-1 flex-shrink-0" />
                    <div>
                      <p className="text-sm text-white/60 mb-1">Kinh nghiệm</p>
                      <p className="text-white/90">{authorInfo.yearsOfExperience} năm</p>
                    </div>
                  </div>
                )}
              </div>

              {!authorInfo.bio &&
                (!authorInfo.phone || authorInfo.phone.trim() === '') &&
                (!authorInfo.email || authorInfo.email.trim() === '') &&
                (!authorInfo.location || authorInfo.location.trim() === '') &&
                (!authorInfo.specialization || authorInfo.specialization.trim() === '') &&
                (!authorInfo.yearsOfExperience || authorInfo.yearsOfExperience === 0) && (
                  <div className="text-center py-12">
                    <User className="w-16 h-16 text-white/30 mx-auto mb-4" />
                    <p className="text-white/50">Chưa có thông tin cá nhân</p>
                  </div>
                )}
            </div>
          )}

          {/* Social Media Tab */}
          {activeTab === 'social' && (
            <div className="bg-white/5 backdrop-blur-sm rounded-xl p-8 border border-white/10">
              <h2 className="text-2xl font-bold text-white mb-6">Mạng xã hội</h2>

              {authorInfo.socialLinks && (
                authorInfo.socialLinks.facebook ||
                authorInfo.socialLinks.twitter ||
                authorInfo.socialLinks.instagram ||
                authorInfo.socialLinks.website
              ) ? (
                <div className="grid md:grid-cols-2 gap-6">
                  {authorInfo.socialLinks.facebook && (
                    <a
                      href={authorInfo.socialLinks.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-4 p-4 bg-white/5 rounded-lg hover:bg-white/10 transition border border-white/10 hover:border-blue-400/50"
                    >
                      <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center">
                        <Facebook className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <p className="text-sm text-white/60">Facebook</p>
                        <p className="text-white font-medium">Xem trang Facebook</p>
                      </div>
                    </a>
                  )}

                  {authorInfo.socialLinks.twitter && (
                    <a
                      href={authorInfo.socialLinks.twitter}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-4 p-4 bg-white/5 rounded-lg hover:bg-white/10 transition border border-white/10 hover:border-sky-400/50"
                    >
                      <div className="w-12 h-12 bg-sky-500 rounded-full flex items-center justify-center">
                        <Twitter className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <p className="text-sm text-white/60">Twitter / X</p>
                        <p className="text-white font-medium">Theo dõi Twitter</p>
                      </div>
                    </a>
                  )}

                  {authorInfo.socialLinks.instagram && (
                    <a
                      href={authorInfo.socialLinks.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-4 p-4 bg-white/5 rounded-lg hover:bg-white/10 transition border border-white/10 hover:border-pink-400/50"
                    >
                      <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-pink-500 rounded-full flex items-center justify-center">
                        <Instagram className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <p className="text-sm text-white/60">Instagram</p>
                        <p className="text-white font-medium">Theo dõi Instagram</p>
                      </div>
                    </a>
                  )}

                  {authorInfo.socialLinks.website && (
                    <a
                      href={authorInfo.socialLinks.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-4 p-4 bg-white/5 rounded-lg hover:bg-white/10 transition border border-white/10 hover:border-green-400/50"
                    >
                      <div className="w-12 h-12 bg-green-600 rounded-full flex items-center justify-center">
                        <Globe className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <p className="text-sm text-white/60">Website</p>
                        <p className="text-white font-medium">Truy cập Website</p>
                      </div>
                    </a>
                  )}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Globe className="w-16 h-16 text-white/30 mx-auto mb-4" />
                  <p className="text-white/50">Chưa có thông tin mạng xã hội</p>
                </div>
              )}
            </div>
          )}

          {/* Bank Info Tab */}
          {activeTab === 'bank' && (
            <div className="bg-white/5 backdrop-blur-sm rounded-xl p-8 border border-white/10">
              <h2 className="text-2xl font-bold text-white mb-6">Thông tin ngân hàng</h2>

              {authorInfo.bankAccount && (
                authorInfo.bankAccount.bankName ||
                authorInfo.bankAccount.accountNumber ||
                authorInfo.bankAccount.accountHolder
              ) ? (
                <div className="space-y-6">
                  <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 mb-6">
                    <p className="text-sm text-yellow-300">
                      <strong>Lưu ý:</strong> Thông tin ngân hàng được sử dụng để thanh toán doanh thu từ audiobook.
                    </p>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    {authorInfo.bankAccount.bankName && (
                      <div className="flex items-start gap-3">
                        <Building2 className="w-5 h-5 text-indigo-300 mt-1 flex-shrink-0" />
                        <div>
                          <p className="text-sm text-white/60 mb-1">Tên ngân hàng</p>
                          <p className="text-white/90 font-medium">{authorInfo.bankAccount.bankName}</p>
                        </div>
                      </div>
                    )}

                    {authorInfo.bankAccount.accountNumber && (
                      <div className="flex items-start gap-3">
                        <CreditCard className="w-5 h-5 text-indigo-300 mt-1 flex-shrink-0" />
                        <div>
                          <p className="text-sm text-white/60 mb-1">Số tài khoản</p>
                          <p className="text-white/90 font-mono tracking-wider">{authorInfo.bankAccount.accountNumber}</p>
                        </div>
                      </div>
                    )}

                    {authorInfo.bankAccount.accountHolder && (
                      <div className="flex items-start gap-3 md:col-span-2">
                        <User className="w-5 h-5 text-indigo-300 mt-1 flex-shrink-0" />
                        <div>
                          <p className="text-sm text-white/60 mb-1">Tên chủ tài khoản</p>
                          <p className="text-white/90 font-medium">{authorInfo.bankAccount.accountHolder}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <CreditCard className="w-16 h-16 text-white/30 mx-auto mb-4" />
                  <p className="text-white/50">Chưa có thông tin ngân hàng</p>
                </div>
              )}
            </div>
          )}

          {/* Audiobooks Tab */}
          {activeTab === 'audiobooks' && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-white">
                  Audiobooks của tác giả ({authorInfo.audiobooks.length})
                </h2>

                <div className="flex gap-2">
                  <button
                    onClick={() => setSortBy('recent')}
                    className={`px-4 py-2 rounded-lg transition text-sm ${
                      sortBy === 'recent'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white/5 text-white/70 hover:bg-white/10'
                    }`}
                  >
                    Mới nhất
                  </button>
                  <button
                    onClick={() => setSortBy('popular')}
                    className={`px-4 py-2 rounded-lg transition text-sm ${
                      sortBy === 'popular'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white/5 text-white/70 hover:bg-white/10'
                    }`}
                  >
                    Phổ biến
                  </button>
                  <button
                    onClick={() => setSortBy('rating')}
                    className={`px-4 py-2 rounded-lg transition text-sm ${
                      sortBy === 'rating'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white/5 text-white/70 hover:bg-white/10'
                    }`}
                  >
                    Đánh giá cao
                  </button>
                </div>
              </div>

              {authorInfo.audiobooks.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                  {authorInfo.audiobooks.map((book) => (
                    <Link
                      key={book._id}
                      to={`/audiobooks/${book._id}`}
                      className="group"
                    >
                      <div className="bg-white/5 backdrop-blur-sm rounded-xl overflow-hidden hover:bg-white/10 transition border border-white/10 hover:border-indigo-400/50 hover:shadow-xl hover:shadow-indigo-500/20">
                        <div className="relative aspect-square overflow-hidden">
                          <img
                            src={`${import.meta.env.VITE_API_URL}${book.coverImage}`}
                            alt={book.title}
                            className="w-full h-full object-cover group-hover:scale-110 transition duration-300"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.src = 'https://via.placeholder.com/300x300?text=No+Cover';
                            }}
                          />

                          {book.isFree && (
                            <div className="absolute top-2 right-2 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                              FREE
                            </div>
                          )}
                        </div>

                        <div className="p-4">
                          <h3 className="text-white font-semibold mb-2 line-clamp-2 group-hover:text-indigo-300 transition">
                            {book.title}
                          </h3>

                          <div className="flex items-center gap-2 text-sm text-white/70 mb-2">
                            <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                            <span>{book.rating.toFixed(1)}</span>
                            <span>({book.totalReviews})</span>
                          </div>

                          <div className="flex items-center gap-2 text-sm text-white/60 mb-3">
                            <Clock className="w-4 h-4" />
                            <span>{formatDuration(book.duration)}</span>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-xs bg-indigo-500/20 text-indigo-200 px-2 py-1 rounded">
                              {book.genre}
                            </span>
                            {book.isFree ? (
                              <span className="text-green-400 font-semibold">Miễn phí</span>
                            ) : (
                              <span className="text-white font-semibold">
                                {book.price.toLocaleString()} ₫
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 bg-white/5 backdrop-blur-sm rounded-xl border border-white/10">
                  <Book className="w-16 h-16 text-white/30 mx-auto mb-4" />
                  <p className="text-white/70 text-lg">
                    Tác giả chưa có audiobook nào
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </CustomerLayout>
  );
};

export default AuthorPublicProfile;