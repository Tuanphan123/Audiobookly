
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import apiClient from '../../utils/axios';
import AuthService from "../../services/AuthService";

interface Audiobook {
  _id: string;
  title: string;
  author: string;
  narrator: string;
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
}

interface LoginFormData {
  email: string;
  password: string;
  rememberMe: boolean;
}

const AudioBookLogin: React.FC = () => {
  const navigate = useNavigate();
  const [newReleases, setNewReleases] = useState<Audiobook[]>([]);
  const [trending, setTrending] = useState<Audiobook[]>([]);
  const [recommended, setRecommended] = useState<Audiobook[]>([]);
  const [genres, setGenres] = useState<string[]>([]);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [formData, setFormData] = useState<LoginFormData>({
    email: '',
    password: '',
    rememberMe: false
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>('');

  // THÊM baseUrl
  const baseUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

  useEffect(() => {
    loadNewReleases();
    loadTrending();
    loadRecommended();
    loadGenres();
  }, []);

  const loadNewReleases = async () => {
    try {
      const response = await apiClient.get('/audiobooks?sortBy=createdAt&limit=8');
      if (response.data.success) {
        setNewReleases(response.data.data.audiobooks);
      }
    } catch (error) {
      console.error('Error loading new releases:', error);
    }
  };

  const loadTrending = async () => {
    try {
      const response = await apiClient.get('/audiobooks?sortBy=popular&limit=8');
      if (response.data.success) {
        setTrending(response.data.data.audiobooks);
      }
    } catch (error) {
      console.error('Error loading trending:', error);
    }
  };

  const loadRecommended = async () => {
    try {
      const response = await apiClient.get('/audiobooks?sortBy=rating&limit=8');
      if (response.data.success) {
        setRecommended(response.data.data.audiobooks);
      }
    } catch (error) {
      console.error('Error loading recommended:', error);
    }
  };

  const loadGenres = async () => {
    try {
      const response = await apiClient.get('/audiobooks/genres');
      if (response.data.success) {
        setGenres(response.data.data);
      }
    } catch (error) {
      console.error('Error loading genres:', error);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    setError('');
  };

  const handleLogin = async () => {
    if (!formData.email || !formData.password) {
      setError('Vui lòng nhập đầy đủ email và mật khẩu');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const response = await AuthService.login(formData.email, formData.password);
      localStorage.setItem('accessToken', response.accessToken);
      localStorage.setItem('refreshToken', response.refreshToken);
      localStorage.setItem('user', JSON.stringify(response.user));

      window.dispatchEvent(new Event('auth-changed'));

      setShowLoginModal(false);

      switch (response.user.role) {
        case 'admin':
          navigate('/admin/users', { replace: true });
          break;
        case 'manager':
          navigate('/manager/dashboard', { replace: true });
          break;
        default:
          navigate('/audiobooks', { replace: true });
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại email và mật khẩu.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSocialLogin = (provider: 'google' | 'facebook') => {
    alert(`Đăng nhập với ${provider === 'google' ? 'Google' : 'Facebook'}`);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
    }
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  const formatListens = (listens: number | undefined | null) => {
    if (listens === undefined || listens === null || isNaN(listens)) {
      return '0';
    }

    if (listens >= 1000000) {
      return `${(listens / 1000000).toFixed(1)}M`;
    } else if (listens >= 1000) {
      return `${(listens / 1000).toFixed(1)}K`;
    }
    return listens.toString();
  };

  // Component render card audiobook
  const AudiobookCard = ({ book }: { book: Audiobook }) => (
    <Link
      to={`/audiobook/${book._id}`}
      className="bg-white/10 backdrop-blur-sm rounded-xl overflow-hidden hover:shadow-xl transition group"
    >
      <div className="relative h-64 bg-gray-800">
        <img
          src={`${baseUrl}${book.coverImage}`}
          alt={book.title}
          className="w-full h-full object-cover group-hover:scale-105 transition"
          onError={(e) => {
            e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="256" height="256"%3E%3Crect width="256" height="256" fill="%234f46e5"/%3E%3C/svg%3E';
          }}
        />
        <div className="absolute top-3 left-3 flex flex-col gap-1">
          {book.isFree && (
            <span className="bg-green-500 text-white text-xs px-2 py-1 rounded font-medium">
              Miễn phí
            </span>
          )}
          {book.rating >= 4.5 && (
            <span className="bg-yellow-500 text-white text-xs px-2 py-1 rounded font-medium">
              Bestseller
            </span>
          )}
        </div>
        <div className="absolute top-3 right-3">
          <button className="w-8 h-8 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white/30 transition">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </button>
        </div>
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1">
            <h3 className="text-white font-semibold mb-1 line-clamp-1">{book.title}</h3>
            <p className="text-white/70 text-sm mb-1">{book.author}</p>
            <p className="text-white/50 text-xs mb-2">Người đọc: {book.narrator}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 mb-2">
          <span className="bg-purple-500/20 text-purple-300 text-xs px-2 py-1 rounded">
            {book.genre}
          </span>
          <span className="bg-blue-500/20 text-blue-300 text-xs px-2 py-1 rounded">
            {book.language}
          </span>
        </div>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1">
            <svg className="w-4 h-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
            <span className="text-white text-sm font-medium">{book.rating.toFixed(1)}</span>
            <span className="text-white/50 text-sm">({book.totalReviews})</span>
          </div>
          <div className="flex items-center gap-1 text-white/70 text-xs">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{formatDuration(book.duration)}</span>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-white/70 text-xs">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            <span>{formatListens(book.totalListens)} lượt nghe</span>
          </div>
          <span className="text-purple-300 font-semibold">
            {book.isFree ? 'Miễn phí' : formatPrice(book.price)}
          </span>
        </div>
      </div>
    </Link>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-900 via-purple-800 to-purple-900">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-purple-900/95 backdrop-blur-sm border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-b from-purple-500 to-blue-600 rounded-lg flex items-center justify-center shadow-lg">
                🎧
              </div>
              <span className="text-xl font-bold text-white">AudioBook</span>
            </Link>

            <form onSubmit={handleSearch} className="flex-1 max-w-2xl mx-8">
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm sách, tác giả, thể loại..."
                  className="w-full bg-white/10 backdrop-blur-sm text-white placeholder-white/50 rounded-xl px-4 py-2.5 pl-12 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <button type="submit" className="absolute left-3 top-1/2 -translate-y-1/2">
                  <svg className="w-5 h-5 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </button>
              </div>
            </form>

            <nav className="flex items-center gap-6">
              <button
                onClick={() => setShowLoginModal(true)}
                className="bg-white/10 backdrop-blur-sm text-white font-medium py-2 px-6 rounded-xl hover:bg-white/20 transition"
              >
                Đăng nhập
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-gradient-to-r from-purple-600 via-pink-500 to-blue-600 rounded-3xl overflow-hidden relative">
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-10 left-10 w-32 h-32 bg-white rounded-full blur-3xl"></div>
            <div className="absolute bottom-10 right-10 w-40 h-40 bg-blue-300 rounded-full blur-3xl"></div>
            <div className="absolute top-1/2 left-1/3 w-24 h-24 bg-pink-300 rounded-full blur-2xl"></div>
          </div>

          <div className="relative grid lg:grid-cols-2 gap-8 p-12 items-center">
            <div className="z-10 space-y-6">
              <div className="inline-block">
                <span className="bg-white/20 backdrop-blur-sm text-white text-sm font-semibold px-4 py-2 rounded-full">
                  New Release
                </span>
              </div>

              <h1 className="text-5xl lg:text-6xl font-bold text-white leading-tight">
                Khám phá thế giới<br />
                <span className="bg-gradient-to-r from-yellow-200 to-pink-200 bg-clip-text text-transparent">
                  Audiobook
                </span><br />
                không giới hạn
              </h1>

              <p className="text-xl text-white/90 max-w-lg leading-relaxed">
                Hàng ngàn cuốn sách hay đang chờ bạn. Nghe mọi lúc mọi nơi với chất lượng âm thanh tuyệt vời.
              </p>

              <div className="flex flex-wrap gap-4">
                <Link
                  to="/audiobooks"
                  className="bg-white text-purple-600 font-semibold py-4 px-8 rounded-xl hover:shadow-2xl transition transform hover:scale-105 flex items-center gap-2"
                >
                  Khám phá ngay
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Link>
                <Link
                  to="/audiobooks?isFree=true"
                  className="bg-white/10 backdrop-blur-sm text-white font-semibold py-4 px-8 rounded-xl hover:bg-white/20 transition border-2 border-white/30"
                >
                  Dùng thử miễn phí
                </Link>
              </div>

              <div className="flex gap-8 pt-4">
                <div className="text-center">
                  <div className="text-4xl font-bold text-white">10K+</div>
                  <div className="text-sm text-white/80 mt-1">Audiobooks</div>
                </div>
                <div className="text-center">
                  <div className="text-4xl font-bold text-white">50K+</div>
                  <div className="text-sm text-white/80 mt-1">Người dùng</div>
                </div>
                <div className="text-center">
                  <div className="text-4xl font-bold text-white">4.8</div>
                  <div className="text-sm text-white/80 mt-1">Đánh giá</div>
                </div>
              </div>
            </div>

            <div className="hidden lg:block relative z-10">
              <div className="grid grid-cols-2 gap-4 relative">
                <div className="col-span-2 relative group">
                  <div className="absolute inset-0 bg-gradient-to-t from-purple-900/80 to-transparent rounded-2xl z-10"></div>
                  <img
                    src="https://images.unsplash.com/photo-1589998059171-988d887df646?w=600&h=400&fit=crop"
                    alt="Main"
                    className="w-full h-80 object-cover rounded-2xl shadow-2xl group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute bottom-4 left-4 z-20">
                    <div className="bg-white/20 backdrop-blur-sm rounded-lg px-3 py-2">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                        <span className="text-white text-sm font-medium">Đang nghe: 2,543 người</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="relative group">
                  <div className="absolute inset-0 bg-gradient-to-t from-blue-900/60 to-transparent rounded-xl z-10"></div>
                  <img
                    src="https://images.unsplash.com/photo-1512820790803-83ca734da794?w=300&h=300&fit=crop"
                    alt="Book 1"
                    className="w-full h-48 object-cover rounded-xl shadow-xl group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute top-3 left-3 z-20">
                    <span className="bg-green-500 text-white text-xs font-semibold px-2 py-1 rounded">Miễn phí</span>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 z-20">
                    <div className="bg-white/20 backdrop-blur-sm rounded-lg p-2">
                      <div className="flex items-center gap-1">
                        <svg className="w-4 h-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                        <span className="text-white text-xs font-medium">4.9</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="relative group">
                  <div className="absolute inset-0 bg-gradient-to-t from-pink-900/60 to-transparent rounded-xl z-10"></div>
                  <img
                    src="https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=300&h=300&fit=crop"
                    alt="Book 2"
                    className="w-full h-48 object-cover rounded-xl shadow-xl group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute top-3 left-3 z-20">
                    <span className="bg-yellow-500 text-white text-xs font-semibold px-2 py-1 rounded">Bestseller</span>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 z-20">
                    <div className="bg-white/20 backdrop-blur-sm rounded-lg p-2">
                      <div className="flex items-center gap-1 text-white text-xs">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        <span className="font-medium">12.5K</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="absolute -right-8 top-1/4 bg-white rounded-xl shadow-2xl p-4 animate-float">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                      <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M18 3a1 1 0 00-1.196-.98l-10 2A1 1 0 006 5v9.114A4.369 4.369 0 005 14c-1.657 0-3 .895-3 2s1.343 2 3 2 3-.895 3-2V7.82l8-1.6v5.894A4.37 4.37 0 0015 12c-1.657 0-3 .895-3 2s1.343 2 3 2 3-.895 3-2V3z" />
                      </svg>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500">Đang phát</div>
                      <div className="text-sm font-semibold text-gray-900">Thinking, Fast...</div>
                    </div>
                  </div>
                </div>

                <div className="absolute -left-6 bottom-1/4 bg-white rounded-xl shadow-2xl p-3 animate-float-delayed">
                  <div className="flex items-center gap-2">
                    <div className="flex -space-x-2">
                      <img src="https://ui-avatars.com/api/?name=User1&background=667eea" alt="User" className="w-8 h-8 rounded-full border-2 border-white" />
                      <img src="https://ui-avatars.com/api/?name=User2&background=f56565" alt="User" className="w-8 h-8 rounded-full border-2 border-white" />
                      <img src="https://ui-avatars.com/api/?name=User3&background=48bb78" alt="User" className="w-8 h-8 rounded-full border-2 border-white" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-gray-900">+2.5K</div>
                      <div className="text-xs text-gray-500">Đang nghe</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Genres Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h2 className="text-2xl font-bold text-white mb-6">Thể loại</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {genres.slice(0, 12).map((genre) => (
            <Link
              key={genre}
              to={`/audiobooks?genre=${encodeURIComponent(genre)}`}
              className="bg-white/10 backdrop-blur-sm rounded-xl p-4 text-center hover:bg-white/20 transition"
            >
              <span className="text-white font-medium">{genre}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* New Releases */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-white">Mới phát hành</h2>
          <Link to="/audiobooks?sortBy=createdAt" className="text-purple-300 hover:text-white text-sm font-medium">
            Xem tất cả →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {newReleases.map((book) => (
            <AudiobookCard key={book._id} book={book} />
          ))}
        </div>
      </section>

      {/* Trending */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-white">Thịnh hành</h2>
          <Link to="/audiobooks?sortBy=popular" className="text-purple-300 hover:text-white text-sm font-medium">
            Xem tất cả →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {trending.map((book) => (
            <AudiobookCard key={book._id} book={book} />
          ))}
        </div>
      </section>

      {/* Recommended */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-white">Đề xuất cho bạn</h2>
          <Link to="/audiobooks?sortBy=rating" className="text-purple-300 hover:text-white text-sm font-medium">
            Xem tất cả →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {recommended.map((book) => (
            <Link
              key={book._id}
              to={`/audiobook/${book._id}`}
              className="bg-white/10 backdrop-blur-sm rounded-xl overflow-hidden hover:shadow-xl transition group"
            >
              <div className="relative h-64 bg-gray-800">
                <img
                  src={`${baseUrl}${book.coverImage}`}  // ĐÃ THÊM baseUrl
                  alt={book.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition"
                  onError={(e) => {  // ĐÃ THÊM onError handler
                    e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="256" height="256"%3E%3Crect width="256" height="256" fill="%234f46e5"/%3E%3C/svg%3E';
                  }}
                />
                <div className="absolute top-3 left-3 flex flex-col gap-1">
                  {book.isFree && (
                    <span className="bg-green-500 text-white text-xs px-2 py-1 rounded font-medium">
                      Miễn phí
                    </span>
                  )}
                  {book.rating >= 4.5 && (
                    <span className="bg-yellow-500 text-white text-xs px-2 py-1 rounded font-medium">
                      Bestseller
                    </span>
                  )}
                </div>
              </div>
              <div className="p-4">
                <h3 className="text-white font-semibold mb-1 line-clamp-1">{book.title}</h3>
                <p className="text-white/70 text-sm mb-1">{book.author}</p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <svg className="w-4 h-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                    <span className="text-white text-sm font-medium">{book.rating.toFixed(1)}</span>
                  </div>
                  <span className="text-purple-300 font-semibold text-sm">
                    {book.isFree ? 'Miễn phí' : formatPrice(book.price)}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-purple-950 text-white mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-gradient-to-b from-purple-500 to-blue-600 rounded-lg flex items-center justify-center">
                  🎧
                </div>
                <span className="text-xl font-bold">AudioBook</span>
              </div>
              <p className="text-white/70 text-sm">
                Nền tảng audiobook hàng đầu Việt Nam. Mang đến trải nghiệm đọc sách tuyệt vời.
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Liên kết nhanh</h3>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="text-white/70 hover:text-white" onClick={() => setShowLoginModal(true)}>Thư viện</a></li>
                <li><a href="#" className="text-white/70 hover:text-white" onClick={() => setShowLoginModal(true)}>Danh sách yêu thích</a></li>
                <li><a href="#" className="text-white/70 hover:text-white" onClick={() => setShowLoginModal(true)}>Đơn hàng</a></li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Hỗ trợ</h3>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="text-white/70 hover:text-white">Trung tâm trợ giúp</a></li>
                <li><a href="#" className="text-white/70 hover:text-white">Điều khoản sử dụng</a></li>
                <li><a href="#" className="text-white/70 hover:text-white">Chính sách bảo mật</a></li>
                <li><a href="#" className="text-white/70 hover:text-white">Liên hệ</a></li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Kết nối với chúng tôi</h3>
              <div className="flex gap-4">
                <a href="#" className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center hover:bg-white/20 transition">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                </a>
                <a href="#" className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center hover:bg-white/20 transition">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z" />
                  </svg>
                </a>
                <a href="#" className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center hover:bg-white/20 transition">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678c-3.405 0-6.162 2.76-6.162 6.162 0 3.405 2.76 6.162 6.162 6.162 3.405 0 6.162-2.76 6.162-6.162 0-3.405-2.76-6.162-6.162-6.162zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405c0 .795-.646 1.44-1.44 1.44-.795 0-1.44-.646-1.44-1.44 0-.794.646-1.439 1.44-1.439.793-.001 1.44.645 1.44 1.439z" />
                  </svg>
                </a>
              </div>
            </div>
          </div>
          <div className="border-t border-white/10 mt-8 pt-8 text-center text-sm text-white/70">
            <p>&copy; 2024 AudioBook. All rights reserved.</p>
          </div>
        </div>
      </footer>

      {/* Login Modal */}
      {showLoginModal && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto"
          onClick={() => setShowLoginModal(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl p-6 sm:p-8 w-full max-w-md max-h-[90vh] overflow-y-auto relative"
            onClick={e => e.stopPropagation()}
          >
            <button
              className="absolute top-4 right-4 text-gray-500 hover:text-gray-700"
              onClick={() => setShowLoginModal(false)}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">Chào mừng đến AudioBook</h2>
            <p className="text-sm text-gray-500 text-center mb-6">
              Đăng nhập hoặc tạo tài khoản để trải nghiệm đầy đủ
            </p>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-2 rounded-lg mb-4 text-sm">
                {error}
              </div>
            )}

            <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
            <div className="flex items-center bg-gray-100 rounded-lg px-4 py-3 mb-4">
              <svg className="w-5 h-5 text-gray-500 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <input
                type="email"
                name="email"
                placeholder="your@email.com"
                value={formData.email}
                onChange={handleInputChange}
                className="flex-1 bg-transparent outline-none text-gray-700 placeholder-gray-500"
              />
            </div>

            <label className="block text-sm font-medium text-gray-700 mb-2">Mật khẩu</label>
            <div className="flex items-center bg-gray-100 rounded-lg px-4 py-3 mb-4">
              <svg className="w-5 h-5 text-gray-500 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 11c0-1.1-.9-2-2-2s-2 .9-2 2 2 4 2 4m2-4c0-1.1.9-2 2-2s2 .9 2 2-2 4-2 4m-4-8h4l-2 7h-4l2-7z" />
              </svg>
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={handleInputChange}
                className="flex-1 bg-transparent outline-none text-gray-700 placeholder-gray-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="ml-2"
              >
                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={showPassword ? "M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L5.636 5.636m4.242 4.242L15 15" : "M15 12a3 3 0 11-6 0 3 3 0 016 0z"} />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              </button>
            </div>

            <div className="flex justify-between items-center mb-6">
              <label className="flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  name="rememberMe"
                  checked={formData.rememberMe}
                  onChange={handleInputChange}
                  className="w-4 h-4 mr-2 accent-purple-600 rounded"
                />
                <span className="text-sm text-gray-700">Lưu đăng nhập</span>
              </label>
              <Link to="/forgot-password" className="text-sm text-purple-600 hover:underline">
                Quên mật khẩu?
              </Link>
            </div>

            <button
              onClick={handleLogin}
              disabled={isLoading}
              className="w-full bg-gray-900 text-white py-3 rounded-lg font-medium hover:bg-gray-800 disabled:opacity-50 transition mb-4"
            >
              {isLoading ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>

            <div className="text-center mb-6">
              <span className="text-sm text-gray-600">
                Chưa có tài khoản?{' '}
                <Link
                  to="/register"
                  className="text-purple-600 font-medium hover:underline"
                  onClick={() => setShowLoginModal(false)}
                >
                  Đăng ký ngay
                </Link>
              </span>
            </div>

            <div className="flex items-center my-6">
              <div className="flex-1 h-px bg-gray-300"></div>
              <span className="px-3 text-sm text-gray-500">Hoặc đăng nhập với</span>
              <div className="flex-1 h-px bg-gray-300"></div>
            </div>

            <button
              onClick={() => handleSocialLogin('google')}
              className="w-full flex items-center justify-center border border-gray-300 rounded-lg py-3 mb-3 hover:bg-gray-50 transition"
            >
              <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5 mr-2" />
              <span className="text-gray-900 font-medium">Google</span>
            </button>
            <button
              onClick={() => handleSocialLogin('facebook')}
              className="w-full flex items-center justify-center border border-gray-300 rounded-lg py-3 hover:bg-gray-50 transition"
            >
              <img src="https://static.xx.fbcdn.net/rsrc.php/yo/r/iRmz9lCMBD2.ico" alt="Facebook" className="w-5 h-5 mr-2" />
              <span className="text-gray-900 font-medium">Facebook</span>
            </button>
          </div>
        </div>
      )}

      {/* Scroll to top button */}
      <button
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="fixed bottom-8 right-8 bg-white rounded-full p-4 shadow-xl hover:scale-110 transition z-40"
      >
        <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
        </svg>
      </button>
    </div>
  );
};

export default AudioBookLogin;