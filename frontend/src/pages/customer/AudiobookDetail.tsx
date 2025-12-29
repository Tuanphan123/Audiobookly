
import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams, useLocation, Location } from 'react-router-dom';
import apiClient from '../../utils/axios';
import { useCart } from '../../contexts/CartContext';
import CustomerLayout from '../../layouts/CustomerLayout';
import AudiobookStats from '../../components/customer/AudiobookStats';
import AudioPlayer from '../../components/customer/AudioPlayer';
import AudiobookDescription from '../../components/customer/AudiobookDescription';
import ReviewsSection from '../../components/customer/ReviewsSection';
import SimilarAudiobooks from '../../components/customer/SimilarAudiobooks';
import { useAudioPlayer } from '../../contexts/AudioPlayerContext';
import InlineReviewForm from '../../components/customer/InlineReviewForm';
import { NavigationState } from "../../types/Author";
import { Play, Clock } from 'lucide-react';
import { ReviewsService } from '../../services/manager/ReviewsService';

interface Chapter {
  _id: string;
  title: string;
  audioUrl: string;
  duration: number;
  order: number;
}

interface Audiobook {
  _id: string;
  title: string;
  author: string;
  narrator: string;
  publisher: string;
  publishedDate: string;
  coverImage: string;
  price: number;
  isFree: boolean;
  rating: number;
  totalReviews: number;
  totalListens: number;
  duration: number;
  genre: string;
  description: string;
  language: string;
  demoAudioUrl: string;
  fullAudioUrl: string;
  chapters: Chapter[];
  uploadedBy?: {
    _id: string;
    name?: string;
  };
}

interface Review {
  _id: string;
  userId: {
    _id: string;
    name: string;
    avatar: string;
  };
  rating: number;
  comment: string;
  images: string[];
  videos: string[];
  likes: string[];
  createdAt: string;
  updatedAt: string;
}

// ✅ THÊM: Interface cho access info
interface AccessInfo {
  hasAccess: boolean;
  isAuthor: boolean;
  isFree: boolean;
  hasPurchased: boolean;
}

const AudiobookDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation() as Location<NavigationState>;
  const navigate = useNavigate();

  const [user, setUser] = useState<any>(null);
  const [audiobook, setAudiobook] = useState<Audiobook | null>(null);
  const [similarBooks, setSimilarBooks] = useState<Audiobook[]>([]);
  const { refreshCart } = useCart();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'description' | 'reviews'>('description');
  const [reviewFilter, setReviewFilter] = useState<number | null>(null);
  const [isInWishlist, setIsInWishlist] = useState(false);

  // ✅ THAY ĐỔI: Dùng accessInfo thay vì hasAccess và isOwnAudiobook riêng lẻ
  const [accessInfo, setAccessInfo] = useState<AccessInfo>({
    hasAccess: false,
    isAuthor: false,
    isFree: false,
    hasPurchased: false
  });

  const [showNotification, setShowNotification] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState('');
  const { playAudiobook, playChapter } = useAudioPlayer();
  const [showReviewForm, setShowReviewForm] = useState(false);

  useEffect(() => {
    loadUserData();
  }, []);

  useEffect(() => {
    loadAudiobookDetail();
    loadReviews();
    if (user) {
      checkWishlist();
      checkAccess();
    }
  }, [id, user]);

  // Reload khi quay lại từ edit
  useEffect(() => {
    if (location.state?.refresh || location.state?.updated) {
      console.log('🔄 Reloading audiobook after update');
      loadAudiobookDetail();

      if (location.state?.updated) {
        setTimeout(() => {
          const coverImages = document.querySelectorAll('img[alt*="Cover"]');
          coverImages.forEach((img: any) => {
            const src = img.src;
            img.src = '';
            img.src = src.split('?')[0] + '?t=' + Date.now();
          });
        }, 100);
      }

      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const loadUserData = () => {
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
  };

  const loadAudiobookDetail = async () => {
    setLoading(true);
    try {
      const timestamp = Date.now();
      const response = await apiClient.get(`/audiobooks/${id}?t=${timestamp}`);

      if (response.data.success) {
        console.log('📖 Audiobook loaded:', response.data.data.audiobook);
        const loadedAudiobook = response.data.data.audiobook;
        setAudiobook(loadedAudiobook);
        setSimilarBooks(response.data.data.similar || []);
      }
    } catch (error) {
      console.error('❌ Error loading audiobook:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadReviews = async () => {
    try {
      const response = await ReviewsService.getAudiobookReviews(id!, {
        rating: reviewFilter || undefined,
        sortBy: 'recent',
        limit: 10
      });

      if (response.success) {
        setReviews(response.data.reviews);
      }
    } catch (error) {
      console.error('Error loading reviews:', error);
      // Không hiển thị lỗi cho user, chỉ set reviews = []
      setReviews([]);
    }
  };

  const checkWishlist = async () => {
    try {
      const response = await apiClient.get('/wishlist');
      if (response.data.success) {
        const items = response.data.data.items || [];

        setIsInWishlist(items.some((item: any) => {
          if (item.audiobookId && typeof item.audiobookId === 'object') {
            return item.audiobookId._id === id;
          }
          if (item.audiobookId && typeof item.audiobookId === 'string') {
            return item.audiobookId === id;
          }
          if (item.audiobook && typeof item.audiobook === 'object') {
            return item.audiobook._id === id;
          }
          if (item.audiobook && typeof item.audiobook === 'string') {
            return item.audiobook === id;
          }
          return false;
        }));
      }
    } catch (error) {
      console.error('Error checking wishlist:', error);
      setIsInWishlist(false);
    }
  };

  // ✅ SỬA: checkAccess function mới
  const checkAccess = async () => {
    try {
      const response = await apiClient.get(`/audiobooks/${id}/access`);
      if (response.data.success) {
        const data = response.data.data;

        setAccessInfo({
          hasAccess: data.hasAccess || false,
          isAuthor: data.isAuthor || false,
          isFree: data.isFree || false,
          hasPurchased: data.hasPurchased || false
        });

        console.log('✅ Access info loaded:', {
          hasAccess: data.hasAccess,
          isAuthor: data.isAuthor,
          isFree: data.isFree,
          hasPurchased: data.hasPurchased
        });
      }
    } catch (error) {
      console.error('❌ Error checking access:', error);
      setAccessInfo({
        hasAccess: false,
        isAuthor: false,
        isFree: false,
        hasPurchased: false
      });
    }
  };

  const handleAddToCart = async () => {
    try {
      const response = await apiClient.post('/cart/add', {
        audiobookId: id,
        quantity: 1
      });
      if (response.data.success) {
        await refreshCart();
        setNotificationMessage('Đã thêm vào giỏ hàng');
        setShowNotification(true);
        setTimeout(() => setShowNotification(false), 3000);
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Không thể thêm vào giỏ hàng';

      if (errorMessage.includes('your own audiobook')) {
        alert('Bạn không thể mua audiobook của chính mình. Bạn đã có quyền truy cập đầy đủ.');
      } else if (errorMessage.includes('already own')) {
        alert('Bạn đã sở hữu audiobook này');
      } else {
        alert(errorMessage);
      }
    }
  };

  const handleAddToLibrary = async () => {
    try {
      const response = await apiClient.post('/orders/free', {
        audiobookId: id
      });

      if (response.data.success) {
        // ✅ Cập nhật accessInfo sau khi thêm vào thư viện
        setAccessInfo(prev => ({
          ...prev,
          hasAccess: true,
          hasPurchased: true
        }));

        setNotificationMessage('Đã thêm vào thư viện');
        setShowNotification(true);
        setTimeout(() => {
          setShowNotification(false);
        }, 3000);
      }
    } catch (error: any) {
      alert(error.response?.data?.message || 'Không thể thêm vào thư viện');
    }
  };

  const handleToggleWishlist = async () => {
    try {
      if (isInWishlist) {
        const wishlistResponse = await apiClient.get('/wishlist');
        const items = wishlistResponse.data.data.items || [];

        const item = items.find((i: any) => {
          if (!i) return false;
          if (i.audiobookId && typeof i.audiobookId === 'object') {
            return i.audiobookId._id === id;
          }
          if (i.audiobookId && typeof i.audiobookId === 'string') {
            return i.audiobookId === id;
          }
          if (i.audiobook && typeof i.audiobook === 'object') {
            return i.audiobook._id === id;
          }
          if (i.audiobook && typeof i.audiobook === 'string') {
            return i.audiobook === id;
          }
          return false;
        });

        if (item) {
          await apiClient.delete(`/wishlist/item/${item._id}`);
          setIsInWishlist(false);
          setNotificationMessage('Đã xóa khỏi yêu thích');
          setShowNotification(true);
          setTimeout(() => setShowNotification(false), 3000);
        }
      } else {
        const response = await apiClient.post('/wishlist/add', {
          audiobookId: id
        });

        if (response.data.success) {
          setIsInWishlist(true);
          setNotificationMessage('Đã thêm vào yêu thích');
          setShowNotification(true);
          setTimeout(() => setShowNotification(false), 3000);
        }
      }
    } catch (error: any) {
      console.error('Toggle wishlist error:', error.response || error);
      alert(error.response?.data?.message || 'Failed to update wishlist');
    }
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const handlePlayChapter = (chapter: Chapter, index: number) => {
    // ✅ SỬA: Dùng accessInfo
    if (!accessInfo.hasAccess) {
      alert('Bạn cần mua audiobook này để nghe các chương');
      return;
    }

    if (audiobook?._id) {
      playChapter(audiobook._id, index);
      console.log('🎵 Playing chapter:', {
        audiobookId: audiobook._id,
        chapterIndex: index,
        chapterTitle: chapter.title
      });
    }
  };

  if (loading) {
    return (
      <CustomerLayout>
        <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-400"></div>
        </div>
      </CustomerLayout>
    );
  }

  if (!audiobook) {
    return (
      <CustomerLayout>
        <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 flex items-center justify-center min-h-screen">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-slate-800 mb-4">Không tìm thấy audiobook</h2>
            <Link to="/audiobooks" className="text-indigo-300 hover:text-slate-800">
              Quay lại danh sách
            </Link>
          </div>
        </div>
      </CustomerLayout>
    );
  }

  return (
    <CustomerLayout>
      <div className="bg-gradient-to-b from-sky-50 via-blue-50 to-sky-50 min-h-screen">
        {/* Breadcrumb */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <nav className="flex items-center gap-2 text-sm text-slate-900">
            <Link to="/home" className="hover:text-slate-800">Trang chủ</Link>
            <span>/</span>
            <Link to="/audiobooks" className="hover:text-slate-800">Audiobooks</Link>
            <span>/</span>
            <span className="text-slate-800">{audiobook.title}</span>
          </nav>
        </div>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Left Column - Cover & Actions */}
            <div className="lg:col-span-1">
              <div className="sticky top-24">
                {/* ✅ SỬA: Badge cho audiobook của mình - dùng accessInfo.isAuthor */}
                {accessInfo.isAuthor && (
                  <div className="mb-4 bg-blue-100 border border-blue-100 rounded-lg p-4">
                    <div className="flex items-center gap-2 text-green-700">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span className="font-semibold">Audiobook của bạn</span>
                    </div>
                    <p className="text-green-600 text-sm mt-1">
                      Bạn có quyền truy cập đầy đủ
                    </p>
                  </div>
                )}

                <div className="bg-shadow-lg, border-slate-200 backdrop-blur-sm rounded-xl overflow-hidden shadow-xl border border-slate-800/10">
                  {/* Cover Image */}
                  <div className="relative aspect-square">
                    <img
                      src={`${import.meta.env.VITE_API_URL}${audiobook.coverImage}?t=${Date.now()}`}
                      alt={`${audiobook.title} Cover`}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = 'https://via.placeholder.com/400x400?text=No+Cover';
                      }}
                    />

                    {/* Wishlist Button */}
                    <button
                      onClick={handleToggleWishlist}
                      className="absolute top-4 right-4 w-10 h-10 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-black/70 transition group"
                      title={isInWishlist ? 'Xóa khỏi yêu thích' : 'Thêm vào yêu thích'}
                    >
                      <svg
                        className={`w-6 h-6 transition ${isInWishlist ? 'text-red-500 fill-red-500' : 'text-slate-800 group-hover:text-red-500'}`}
                        fill={isInWishlist ? 'currentColor' : 'none'}
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                        />
                      </svg>
                    </button>
                  </div>

                  {/* Actions */}
                  <div className="p-6 space-y-3">
                    {/* Price */}
                    <div className="text-center">
                      {audiobook.isFree ? (
                        <span className="text-2xl font-bold text-emerald-600">Miễn phí</span>
                      ) : (
                        <span className="text-2xl font-bold text-slate-800">
                          {audiobook.price.toLocaleString('vi-VN')}₫
                        </span>
                      )}
                    </div>

                    {/* ✅ SỬA: Action Buttons - Logic ĐÚNG với thứ tự ưu tiên */}
                    {accessInfo.isAuthor ? (
                      // 👤 AUTHOR: Nút "Nghe ngay" màu xanh lá
                      <button
                        onClick={() => playAudiobook(audiobook._id)}
                        className="w-full py-3 bg-gradient-to-r from-blue-400 to-emerald-600 text-slate-800 rounded-lg font-semibold hover:from-blue-700 hover:to-emerald-700 transition flex items-center justify-center gap-2 shadow-lg"
                      >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                        Nghe ngay
                      </button>
                    ) : accessInfo.isFree && !accessInfo.hasPurchased ? (
                      // 🆓 MIỄN PHÍ & CHƯA THÊM: Nút "Thêm vào thư viện"
                      <button
                        onClick={handleAddToLibrary}
                        className="w-full py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-slate-800 rounded-lg font-semibold hover:from-green-700 hover:to-emerald-700 transition flex items-center justify-center gap-2 shadow-lg"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                        Thêm vào thư viện
                      </button>
                    ) : accessInfo.hasPurchased ? (
                      // ✅ ĐÃ MUA/ĐÃ THÊM: Nút "Nghe ngay" màu tím
                      <button
                        onClick={() => playAudiobook(audiobook._id)}
                        className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-indigo-700 transition flex items-center justify-center gap-2 shadow-lg"
                      >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                        Nghe ngay
                      </button>
                    ) : (
                      // 🛒 CHƯA MUA & KHÔNG MIỄN PHÍ: Nút "Thêm vào giỏ hàng"
                      <button
                        onClick={handleAddToCart}
                        className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-indigo-700 transition flex items-center justify-center gap-2 shadow-lg"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                        Thêm vào giỏ hàng
                      </button>
                    )}
                  </div>
                </div>

                <AudiobookStats
                  rating={audiobook.rating}
                  totalReviews={audiobook.totalReviews}
                  totalListens={audiobook.totalListens}
                  duration={audiobook.duration}
                  language={audiobook.language}
                />
              </div>
            </div>

            {/* Right Column - Details */}
            <div className="lg:col-span-2">
              {/* Title & Author */}
              <div className="mb-6">
                <h1 className="text-4xl font-bold text-slate-800 mb-3">{audiobook.title}</h1>
                <div className="flex flex-wrap items-center gap-4 text-slate-900">
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    <span>Tác giả:
                      {audiobook.author ? (
                        <Link
                          to={`/authors/${encodeURIComponent(audiobook.author)}`}
                          className="text-slate-900 font-semibold hover:text-indigo-600 transition ml-1"
                        >
                          {audiobook.author}
                        </Link>
                      ) : (
                        <span className="text-slate-900 font-semibold ml-1">Unknown Author</span>
                      )}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                    </svg>
                    <span>Người đọc: <span className="text-slate-900 font-semibold">{audiobook.narrator}</span></span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-3">
                  <span className="bg-cyan-200 text-indigo-600 px-3 py-1 rounded-full text-sm">
                    {audiobook.genre}
                  </span>
                  <span className="bg-cyan-200 text-cyan-700 px-3 py-1 rounded-full text-sm">
                    {audiobook.language}
                  </span>
                </div>
              </div>

              {/* Demo Audio Player */}
              <div className="bg-blue-100 backdrop-blur-sm rounded-xl p-6 mb-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-slate-800">Nghe thử</h3>
                  <span className="text-slate-900 text-sm">Demo</span>
                </div>
                <AudioPlayer
                  demoAudioUrl={audiobook.demoAudioUrl}
                  audiobookId={audiobook._id}
                />
              </div>

              {/* Chapters List */}
              {audiobook.chapters && audiobook.chapters.length > 0 && (
                <div className="bg-blue-100 backdrop-blur-sm rounded-xl p-6 mb-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xl font-semibold text-slate-800">Danh sách chương</h3>
                    <span className="text-slate-900 text-sm">{audiobook.chapters.length} chương</span>
                  </div>

                  <div className="space-y-3">
                    {audiobook.chapters.map((chapter, index) => (
                      <div
                        key={chapter._id}
                        className="bg-blue-50/30 hover:bg-blue-50/50 rounded-lg p-4 transition group"
                      >
                        <div className="flex items-center gap-4">
                          <div className="flex-shrink-0 w-10 h-10 bg-blue-400 rounded-full flex items-center justify-center text-slate-800 font-semibold">
                            {index + 1}
                          </div>

                          <div className="flex-1 min-w-0">
                            <h4 className="text-slate-800 font-semibold mb-1 truncate">
                              {chapter.title}
                            </h4>
                            <div className="flex items-center gap-2 text-sm text-slate-800/60">
                              <Clock className="w-4 h-4" />
                              <span>{formatDuration(chapter.duration)}</span>
                            </div>
                          </div>

                          {/* ✅ SỬA: Play button dùng accessInfo.hasAccess */}
                          <button
                            onClick={() => handlePlayChapter(chapter, index)}
                            disabled={!accessInfo.hasAccess}
                            className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition ${accessInfo.hasAccess
                              ? 'bg-blue-400 hover:bg-purple-700 text-slate-800'
                              : 'bg-blue-50/30 text-slate-800/40 cursor-not-allowed'
                              }`}
                            title={accessInfo.hasAccess ? 'Phát chương' : 'Cần mua để nghe'}
                          >
                            <Play className="w-5 h-5 ml-0.5" fill="currentColor" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* ✅ SỬA: Thông báo dùng accessInfo */}
                  {!accessInfo.hasAccess && (
                    <div className="mt-6 p-4 bg-purple-500/20 rounded-lg border border-purple-500/30">
                      <p className="text-slate-800/90 text-sm text-center">
                        Mua audiobook này để nghe toàn bộ {audiobook.chapters.length} chương
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Tabs */}
              <div className="mb-6">
                <div className="flex gap-4 border-b border-indigo-400/20">
                  <button
                    onClick={() => setActiveTab('description')}
                    className={`pb-4 px-2 font-semibold transition ${activeTab === 'description'
                      ? 'text-slate-800 border-b-2 border-purple-500'
                      : 'text-slate-900 hover:text-slate-800'
                      }`}
                  >
                    Mô tả
                  </button>
                  <button
                    onClick={() => setActiveTab('reviews')}
                    className={`pb-4 px-2 font-semibold transition ${activeTab === 'reviews'
                      ? 'text-slate-800 border-b-2 border-purple-500'
                      : 'text-slate-900 hover:text-slate-800'
                      }`}
                  >
                    Đánh giá ({audiobook.totalReviews})
                  </button>
                </div>
              </div>

              {/* Tab Content */}
              {activeTab === 'description' && (
                <AudiobookDescription audiobook={audiobook} />
              )}

              {activeTab === 'reviews' && (
                <>
                  {showReviewForm && (
                    <InlineReviewForm
                      audiobookId={audiobook._id}
                      onSuccess={() => {
                        setShowReviewForm(false);
                        loadReviews();
                      }}
                      onCancel={() => setShowReviewForm(false)}
                    />
                  )}

                  <ReviewsSection
                    audiobook={audiobook}
                    reviews={reviews}
                    reviewFilter={reviewFilter}
                    hasAccess={accessInfo.hasAccess}
                    currentUserId={user?._id} //  Truyền user ID
                    onFilterChange={(filter) => {
                      setReviewFilter(filter);
                      loadReviews();
                    }}
                    onNavigateToReview={() => setShowReviewForm(true)}
                    onReviewsChanged={() => {
                      //  Khi review bị xóa, reload tất cả
                      loadReviews();
                      loadAudiobookDetail(); // Reload để cập nhật rating/totalReviews
                    }}
                  />
                </>
              )}
            </div>
          </div>

          {/* Similar Audiobooks */}
          {similarBooks.length > 0 && (
            <SimilarAudiobooks books={similarBooks} />
          )}
        </div>
      </div>

      {/* Notification */}
      {
        showNotification && (
          <div className="fixed top-24 right-6 bg-blue-100 text-slate-800 px-6 py-3 rounded-lg shadow-xl z-50 animate-slide-in">
            {notificationMessage}
          </div>
        )
      }
    </CustomerLayout >
  );
};

export default AudiobookDetail;