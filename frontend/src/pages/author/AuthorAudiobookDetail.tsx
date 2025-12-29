import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Edit, ArrowLeft, DollarSign, Star, Clock, CheckCircle, X, TrendingUp, Play } from 'lucide-react';
import apiClient from '../../utils/axios';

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
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  chapters: Chapter[];
  uploadedBy?: {
    _id: string;
    name?: string;
  };
  revenue?: number;
  monthlyViews?: number[];
}

const AuthorAudiobookDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [audiobook, setAudiobook] = useState<Audiobook | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'stats' | 'chapters'>('overview');
  const [playingChapterIndex, setPlayingChapterIndex] = useState<number | null>(null);
  const [audioRef] = useState(new Audio());
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const baseUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

  useEffect(() => {
    loadAudiobookDetail();
  }, [id]);

  useEffect(() => {
    const audio = audioRef;

    const updateTime = () => setCurrentTime(audio.currentTime);
    const updateDuration = () => setDuration(audio.duration);
    const handleEnded = () => setIsPlaying(false);

    audio.addEventListener('timeupdate', updateTime);
    audio.addEventListener('loadedmetadata', updateDuration);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', updateTime);
      audio.removeEventListener('loadedmetadata', updateDuration);
      audio.removeEventListener('ended', handleEnded);
    };
  }, []);

  const loadAudiobookDetail = async () => {
    setLoading(true);
    try {
      const timestamp = Date.now();
      const response = await apiClient.get(`/audiobooks/${id}?t=${timestamp}`);

      if (response.data.success) {
        console.log('📖 Audiobook loaded:', response.data.data.audiobook);
        const audiobookData = response.data.data.audiobook;

        // ✅ Đảm bảo totalListens và revenue luôn có giá trị mặc định
        setAudiobook({
          ...audiobookData,
          totalListens: audiobookData.totalListens || 0,
          revenue: audiobookData.revenue || 0,
          monthlyViews: audiobookData.monthlyViews || []
        });

        console.log('📊 Stats:', {
          totalListens: audiobookData.totalListens || 0,
          revenue: audiobookData.revenue || 0
        });
      }
    } catch (error) {
      console.error('❌ Error loading audiobook:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price).replace(/\s/g, '');
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || !isFinite(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handlePlayChapter = (chapter: Chapter, index: number) => {
    if (playingChapterIndex === index && isPlaying) {
      // Đang phát chapter này -> Pause
      audioRef.pause();
      setIsPlaying(false);
    } else if (playingChapterIndex === index && !isPlaying) {
      // Chapter này đã load nhưng đang pause -> Resume
      audioRef.play();
      setIsPlaying(true);
    } else {
      // Load chapter mới
      audioRef.src = `${baseUrl}${chapter.audioUrl}`;
      audioRef.play();
      setPlayingChapterIndex(index);
      setIsPlaying(true);
    }
  };

  const togglePlayPause = () => {
    if (isPlaying) {
      audioRef.pause();
      setIsPlaying(false);
    } else {
      audioRef.play();
      setIsPlaying(true);
    }
  };

  const handleSeek = (value: number) => {
    audioRef.currentTime = value;
    setCurrentTime(value);
  };

  const renderStatusBadge = (status: string) => {
    if (status === 'approved') {
      return (
        <span className="px-4 py-2 bg-green-100 text-green-800 text-sm font-semibold rounded-full flex items-center gap-2">
          <CheckCircle className="w-4 h-4" />
          Approved
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span className="px-4 py-2 bg-red-100 text-red-800 text-sm font-semibold rounded-full flex items-center gap-2">
          <X className="w-4 h-4" />
          Rejected
        </span>
      );
    }
    return (
      <span className="px-4 py-2 bg-yellow-100 text-yellow-800 text-sm font-semibold rounded-full flex items-center gap-2">
        <Clock className="w-4 h-4" />
        Pending
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  if (!audiobook) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Không tìm thấy audiobook</h2>
          <button
            onClick={() => navigate('/author/books')}
            className="text-purple-600 hover:text-purple-700"
          >
            Quay lại danh sách
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => navigate('/author/books')}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 transition"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="font-medium">Quay lại danh sách</span>
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <h1 className="text-3xl font-bold text-gray-900">Chi tiết Audiobook</h1>
            {renderStatusBadge(audiobook.status)}
          </div>

          <button
            onClick={() => navigate(`/author/books/edit/${audiobook._id}`)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center gap-2 shadow-sm"
          >
            <Edit className="w-4 h-4" />
            <span className="font-medium">Edit</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Left - Cover Image */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-200 sticky top-8">
            <div className="relative aspect-square">
              <img
                src={`${baseUrl}${audiobook.coverImage}?t=${Date.now()}`}
                alt={audiobook.title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="400"%3E%3Crect width="400" height="400" fill="%23a855f7"/%3E%3C/svg%3E';
                }}
              />

              {/* Price Badge */}
              <div className="absolute top-4 left-4">
                <span className={`px-3 py-1.5 rounded-full text-sm font-semibold shadow-lg ${audiobook.isFree ? 'bg-green-500 text-white' : 'bg-blue-500 text-white'
                  }`}>
                  {audiobook.isFree ? 'Miễn phí' : formatPrice(audiobook.price)}
                </span>
              </div>
            </div>

            <div className="p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-2 line-clamp-2">{audiobook.title}</h2>
              <p className="text-gray-600 mb-1">Tác giả: <span className="font-medium">{audiobook.author}</span></p>
              <p className="text-gray-600 mb-1">Người đọc: <span className="font-medium">{audiobook.narrator}</span></p>
              <p className="text-sm text-gray-500 mb-4">{audiobook.genre}</p>

              <div className="pt-4 border-t border-gray-200 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Thời lượng:</span>
                  <span className="font-semibold text-gray-900">{formatDuration(audiobook.duration)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Ngôn ngữ:</span>
                  <span className="font-semibold text-gray-900">{audiobook.language}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Ngày xuất bản:</span>
                  <span className="font-semibold text-gray-900">
                    {new Date(audiobook.publishedDate).toLocaleDateString('vi-VN')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right - Details */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            {/* Tabs */}
            <div className="flex border-b border-gray-200">
              <button
                onClick={() => setActiveTab('overview')}
                className={`flex-1 px-6 py-4 font-semibold transition ${activeTab === 'overview'
                    ? 'text-purple-600 border-b-2 border-purple-600 bg-purple-50'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
              >
                Tổng quan
              </button>
              <button
                onClick={() => setActiveTab('stats')}
                className={`flex-1 px-6 py-4 font-semibold transition ${activeTab === 'stats'
                    ? 'text-purple-600 border-b-2 border-purple-600 bg-purple-50'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
              >
                Thống kê
              </button>
              <button
                onClick={() => setActiveTab('chapters')}
                className={`flex-1 px-6 py-4 font-semibold transition ${activeTab === 'chapters'
                    ? 'text-purple-600 border-b-2 border-purple-600 bg-purple-50'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
              >
                Chương ({audiobook.chapters?.length || 0})
              </button>
            </div>

            <div className="p-6">
              {/* Overview Tab */}
              {activeTab === 'overview' && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Mô tả</h3>
                  <p className="text-gray-600 leading-relaxed mb-6">{audiobook.description}</p>

                  {audiobook.status === 'rejected' && audiobook.rejectionReason && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                      <h4 className="font-semibold text-red-800 mb-2">Lý do từ chối:</h4>
                      <p className="text-red-700">{audiobook.rejectionReason}</p>
                    </div>
                  )}

                  <div className="bg-gray-50 rounded-lg p-5">
                    <h4 className="font-semibold text-gray-900 mb-4">Thông tin xuất bản</h4>
                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between py-2 border-b border-gray-200">
                        <span className="text-gray-600">Nhà xuất bản:</span>
                        <span className="font-medium text-gray-900">{audiobook.publisher}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-gray-200">
                        <span className="text-gray-600">Ngày xuất bản:</span>
                        <span className="font-medium text-gray-900">
                          {new Date(audiobook.publishedDate).toLocaleDateString('vi-VN')}
                        </span>
                      </div>
                      <div className="flex justify-between py-2">
                        <span className="text-gray-600">File demo:</span>
                        <span className={`font-medium ${audiobook.demoAudioUrl ? 'text-green-600' : 'text-gray-400'}`}>
                          {audiobook.demoAudioUrl ? '✓ Có' : '✗ Chưa có'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Stats Tab */}
              {activeTab === 'stats' && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Thống kê chi tiết</h3>

                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                      <div className="flex items-center gap-2 mb-2">
                        <TrendingUp className="w-4 h-4 text-blue-600" />
                        <p className="text-sm text-blue-600 font-medium">Tổng lượt nghe</p>
                      </div>
                      <p className="text-2xl font-bold text-blue-900">
                        {(audiobook.totalListens || 0).toLocaleString()}
                      </p>
                      <p className="text-xs text-blue-600 mt-1">1 lượt mua = 1 lượt nghe</p>
                    </div>
                    <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                      <div className="flex items-center gap-2 mb-2">
                        <DollarSign className="w-4 h-4 text-green-600" />
                        <p className="text-sm text-green-600 font-medium">Doanh thu</p>
                      </div>
                      <p className="text-2xl font-bold text-green-900">
                        {formatPrice(audiobook.revenue || 0)}
                      </p>
                      <p className="text-xs text-green-600 mt-1">Tổng thu nhập</p>
                    </div>
                    <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200">
                      <div className="flex items-center gap-2 mb-2">
                        <Star className="w-4 h-4 text-yellow-600" />
                        <p className="text-sm text-yellow-600 font-medium">Đánh giá TB</p>
                      </div>
                      <p className="text-2xl font-bold text-yellow-900">{audiobook.rating.toFixed(1)} ⭐</p>
                      <p className="text-xs text-yellow-600 mt-1">Trên 5 sao</p>
                    </div>
                    <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
                      <div className="flex items-center gap-2 mb-2">
                        <Star className="w-4 h-4 text-purple-600" />
                        <p className="text-sm text-purple-600 font-medium">Tổng đánh giá</p>
                      </div>
                      <p className="text-2xl font-bold text-purple-900">{audiobook.totalReviews}</p>
                      <p className="text-xs text-purple-600 mt-1">Lượt đánh giá</p>
                    </div>
                  </div>

                  {audiobook.monthlyViews && audiobook.monthlyViews.length > 0 && (
                    <div className="bg-gray-50 rounded-lg p-5 border border-gray-200">
                      <h4 className="font-semibold text-gray-900 mb-4">Lượt xem 6 tháng gần nhất</h4>
                      <div className="flex items-end justify-between gap-3 h-48">
                        {audiobook.monthlyViews.map((views: number, index: number) => {
                          const maxViews = Math.max(...audiobook.monthlyViews!);
                          const height = maxViews > 0 ? (views / maxViews) * 100 : 0;
                          const months = ['T7', 'T8', 'T9', 'T10', 'T11', 'T12'];

                          return (
                            <div key={index} className="flex-1 flex flex-col items-center gap-2">
                              <div className="w-full flex flex-col items-center">
                                <span className="text-xs font-medium text-gray-700 mb-1">{views}</span>
                                <div
                                  className="w-full bg-gradient-to-t from-purple-600 to-purple-400 rounded-t-lg hover:from-purple-700 hover:to-purple-500 transition cursor-pointer shadow-sm"
                                  style={{ height: `${height}%`, minHeight: '20px' }}
                                  title={`Tháng ${months[index]}: ${views} lượt xem`}
                                ></div>
                              </div>
                              <span className="text-xs text-gray-600 font-medium">{months[index]}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Chapters Tab */}
              {activeTab === 'chapters' && (
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">
                      Danh sách chương
                    </h3>
                    <span className="text-sm text-gray-500">
                      {audiobook.chapters?.length || 0} chương • {formatDuration(audiobook.duration)}
                    </span>
                  </div>

                  {audiobook.chapters && audiobook.chapters.length > 0 ? (
                    <div className="space-y-2">
                      {audiobook.chapters.map((chapter: Chapter, index: number) => (
                        <div key={chapter._id}>
                          <div
                            className="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 transition border border-gray-200"
                          >
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0">
                                {index + 1}
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className="font-medium text-gray-900 mb-1">{chapter.title}</h4>
                                <div className="flex items-center gap-3 text-sm text-gray-500">
                                  <div className="flex items-center gap-1">
                                    <Clock className="w-4 h-4" />
                                    <span>{formatDuration(chapter.duration)}</span>
                                  </div>
                                  <span>•</span>
                                  <span>Chương {index + 1}</span>
                                </div>
                              </div>
                              <button
                                onClick={() => handlePlayChapter(chapter, index)}
                                className={`w-10 h-10 rounded-full flex items-center justify-center text-white transition flex-shrink-0 ${playingChapterIndex === index && isPlaying
                                    ? 'bg-orange-600 hover:bg-orange-700'
                                    : 'bg-purple-600 hover:bg-purple-700'
                                  }`}
                                title={playingChapterIndex === index && isPlaying ? 'Tạm dừng' : 'Phát chương'}
                              >
                                {playingChapterIndex === index && isPlaying ? (
                                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
                                  </svg>
                                ) : (
                                  <Play className="w-5 h-5 ml-0.5" fill="currentColor" />
                                )}
                              </button>
                            </div>
                          </div>

                          {/* Inline Audio Player - hiện dưới chapter đang phát */}
                          {playingChapterIndex === index && (
                            <div className="mt-2 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-lg p-4 border border-purple-200">
                              <div className="flex items-center gap-3 mb-3">
                                <button
                                  onClick={togglePlayPause}
                                  className="w-10 h-10 bg-purple-600 hover:bg-purple-700 rounded-full flex items-center justify-center text-white transition shadow-md"
                                >
                                  {isPlaying ? (
                                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                                      <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
                                    </svg>
                                  ) : (
                                    <Play className="w-5 h-5 ml-0.5" fill="currentColor" />
                                  )}
                                </button>

                                <div className="flex-1">
                                  <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
                                    <span>{formatTime(currentTime)}</span>
                                    <span>{formatTime(duration)}</span>
                                  </div>
                                  <input
                                    type="range"
                                    min="0"
                                    max={duration || 0}
                                    value={currentTime}
                                    onChange={(e) => handleSeek(parseFloat(e.target.value))}
                                    className="w-full h-2 bg-gray-300 rounded-lg appearance-none cursor-pointer"
                                    style={{
                                      background: `linear-gradient(to right, #9333ea 0%, #9333ea ${duration > 0 ? (currentTime / duration) * 100 : 0}%, #e5e7eb ${duration > 0 ? (currentTime / duration) * 100 : 0}%, #e5e7eb 100%)`
                                    }}
                                  />
                                </div>
                              </div>

                              <div className="flex items-center gap-2 text-xs text-purple-700">
                                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                                  <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
                                </svg>
                                <span className="font-medium">Đang phát: {chapter.title}</span>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12 text-gray-500 bg-gray-50 rounded-lg">
                      <p className="text-lg">Chưa có chương nào</p>
                      <p className="text-sm mt-2">Thêm chương để hoàn thiện audiobook</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthorAudiobookDetail;